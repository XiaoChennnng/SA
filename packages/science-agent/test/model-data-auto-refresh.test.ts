import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	autoRefreshModelData,
	isModelDataCheckDue,
	isRemoteModelDataNewer,
	MODEL_DATA_AUTO_REFRESH_INTERVAL_MS,
	readModelDataAutoRefreshState,
} from "../src/core/model-data-auto-refresh.ts";
import { getModelDataCacheDir } from "../src/core/model-data-cache.ts";

const tempDirs: string[] = [];

function createAgentDir(): string {
	const dir = mkdtempSync(join(tmpdir(), "sa-model-data-auto-refresh-"));
	tempDirs.push(dir);
	return dir;
}

function jsonResponse(value: unknown): Response {
	return new Response(JSON.stringify(value), { status: 200, headers: { "content-type": "application/json" } });
}

afterEach(() => {
	vi.unstubAllGlobals();
	for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("model data auto refresh timing", () => {
	const now = Date.parse("2026-12-04T00:00:00.000Z");

	it("checks when no previous check is recorded", () => {
		expect(isModelDataCheckDue(undefined, now)).toBe(true);
	});

	it("skips checks within the interval", () => {
		expect(isModelDataCheckDue(new Date(now - 60_000).toISOString(), now)).toBe(false);
	});

	it("checks again after the interval", () => {
		expect(isModelDataCheckDue(new Date(now - MODEL_DATA_AUTO_REFRESH_INTERVAL_MS).toISOString(), now)).toBe(true);
	});

	it("checks when the stored timestamp is invalid", () => {
		expect(isModelDataCheckDue("not-a-date", now)).toBe(true);
	});
});

describe("model data version comparison", () => {
	it("treats a later catalog as newer", () => {
		expect(isRemoteModelDataNewer("2026-12-04T00:00:00.000Z", "2026-11-26T00:00:00.000Z")).toBe(true);
	});

	it("treats an equal or older catalog as current", () => {
		expect(isRemoteModelDataNewer("2026-11-26T00:00:00.000Z", "2026-11-26T00:00:00.000Z")).toBe(false);
		expect(isRemoteModelDataNewer("2026-11-25T00:00:00.000Z", "2026-11-26T00:00:00.000Z")).toBe(false);
	});

	it("ignores a missing or invalid remote timestamp", () => {
		expect(isRemoteModelDataNewer(undefined, "2026-11-26T00:00:00.000Z")).toBe(false);
		expect(isRemoteModelDataNewer("not-a-date", "2026-11-26T00:00:00.000Z")).toBe(false);
	});

	it("treats any dated catalog as newer than an unknown baseline", () => {
		expect(isRemoteModelDataNewer("2026-12-04T00:00:00.000Z", undefined)).toBe(true);
	});
});

describe("autoRefreshModelData", () => {
	it("does not check within the interval", async () => {
		const agentDir = createAgentDir();
		const cacheDir = getModelDataCacheDir(agentDir);
		mkdirSync(cacheDir, { recursive: true });
		writeFileSync(join(cacheDir, ".auto-refresh.json"), JSON.stringify({ lastCheckedAt: new Date().toISOString() }));
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		const result = await autoRefreshModelData(agentDir);

		expect(result).toEqual({ checked: false, updated: false });
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("records the check without downloading when the published catalog is older", async () => {
		const agentDir = createAgentDir();
		const fetchMock = vi.fn(async () => jsonResponse({ generatedAt: "2000-01-01T00:00:00.000Z", files: {} }));
		vi.stubGlobal("fetch", fetchMock);

		const result = await autoRefreshModelData(agentDir);

		expect(result).toMatchObject({ checked: true, updated: false });
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(readModelDataAutoRefreshState(agentDir).lastCheckedAt).toBeDefined();
	});

	it("downloads and records a newer catalog", async () => {
		const agentDir = createAgentDir();
		const content = JSON.stringify({ "anthropic-messages": { "chat:test-model": { id: "test-model" } } });
		const manifest = {
			generatedAt: "2099-01-01T00:00:00.000Z",
			files: { "anthropic.json": createHash("sha256").update(content).digest("hex") },
		};
		const fetchMock = vi.fn(async (input: string | URL | Request) => {
			const url = String(input);
			return url.endsWith(".manifest.json") ? jsonResponse(manifest) : new Response(content, { status: 200 });
		});
		vi.stubGlobal("fetch", fetchMock);

		const result = await autoRefreshModelData(agentDir);

		expect(result).toEqual({ checked: true, updated: true, generatedAt: manifest.generatedAt });
		const cacheDir = getModelDataCacheDir(agentDir);
		expect(existsSync(join(cacheDir, "anthropic.json"))).toBe(true);
		expect(readFileSync(join(cacheDir, "anthropic.json"), "utf8")).toBe(content);
		expect(readModelDataAutoRefreshState(agentDir).lastCheckedAt).toBeDefined();
	});

	it("does not record a check when the request fails", async () => {
		const agentDir = createAgentDir();
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				throw new Error("network down");
			}),
		);

		await expect(autoRefreshModelData(agentDir)).rejects.toThrow("network down");
		expect(readModelDataAutoRefreshState(agentDir).lastCheckedAt).toBeUndefined();
	});
});
