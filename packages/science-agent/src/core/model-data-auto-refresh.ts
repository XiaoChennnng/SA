import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getBuiltinModelDataGeneratedAt } from "@sa/ai/providers/all";
import { getModelDataCacheDir, readCachedModelData } from "./model-data-cache.ts";
import { fetchRemoteModelDataManifest, refreshModelData } from "./update.ts";

// Check at most once a day so background refreshes never turn into a per-startup download.
export const MODEL_DATA_AUTO_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

const STATE_FILE_NAME = ".auto-refresh.json";

export interface ModelDataAutoRefreshState {
	lastCheckedAt?: string;
}

export interface ModelDataAutoRefreshResult {
	checked: boolean;
	updated: boolean;
	generatedAt?: string;
}

function getStatePath(agentDir: string): string {
	return join(getModelDataCacheDir(agentDir), STATE_FILE_NAME);
}

export function readModelDataAutoRefreshState(agentDir: string): ModelDataAutoRefreshState {
	const path = getStatePath(agentDir);
	if (!existsSync(path)) return {};
	try {
		const value = JSON.parse(readFileSync(path, "utf8")) as { lastCheckedAt?: unknown };
		return typeof value.lastCheckedAt === "string" ? { lastCheckedAt: value.lastCheckedAt } : {};
	} catch {
		return {};
	}
}

function writeModelDataAutoRefreshState(agentDir: string, state: ModelDataAutoRefreshState): void {
	const dir = getModelDataCacheDir(agentDir);
	mkdirSync(dir, { recursive: true });
	writeFileSync(getStatePath(agentDir), JSON.stringify(state));
}

/** Returns whether the last check is old enough (or unreadable) to run again. */
export function isModelDataCheckDue(
	lastCheckedAt: string | undefined,
	now: number,
	intervalMs: number = MODEL_DATA_AUTO_REFRESH_INTERVAL_MS,
): boolean {
	if (!lastCheckedAt) return true;
	const lastChecked = Date.parse(lastCheckedAt);
	if (Number.isNaN(lastChecked)) return true;
	return now - lastChecked >= intervalMs;
}

/** Returns whether the published catalog is newer than the local baseline. */
export function isRemoteModelDataNewer(
	remoteGeneratedAt: string | undefined,
	baselineGeneratedAt: string | undefined,
): boolean {
	if (!remoteGeneratedAt) return false;
	const remote = Date.parse(remoteGeneratedAt);
	if (Number.isNaN(remote)) return false;
	const baseline = baselineGeneratedAt ? Date.parse(baselineGeneratedAt) : Number.NaN;
	if (Number.isNaN(baseline)) return true;
	return remote > baseline;
}

function latestGeneratedAt(cachedGeneratedAt: string | undefined): string | undefined {
	const bundled = getBuiltinModelDataGeneratedAt();
	const cached = cachedGeneratedAt ? Date.parse(cachedGeneratedAt) : Number.NaN;
	const candidates = [Number.isNaN(cached) ? undefined : cached, bundled].filter(
		(value): value is number => value !== undefined,
	);
	if (candidates.length === 0) return undefined;
	return new Date(Math.max(...candidates)).toISOString();
}

/**
 * Checks the catalog published on the fork's main branch and downloads it when it is newer
 * than both the cached catalog and the bundled one. Downloaded data is applied on the next start.
 */
export async function autoRefreshModelData(
	agentDir: string,
	options: { now?: number; intervalMs?: number; signal?: AbortSignal } = {},
): Promise<ModelDataAutoRefreshResult> {
	const state = readModelDataAutoRefreshState(agentDir);
	const now = options.now ?? Date.now();
	if (!isModelDataCheckDue(state.lastCheckedAt, now, options.intervalMs)) {
		return { checked: false, updated: false };
	}

	const remote = await fetchRemoteModelDataManifest(options.signal);
	const baseline = latestGeneratedAt(readCachedModelData(agentDir)?.generatedAt);
	const updated = isRemoteModelDataNewer(remote.generatedAt, baseline);
	if (updated) {
		await refreshModelData(getModelDataCacheDir(agentDir), { signal: options.signal });
	}
	writeModelDataAutoRefreshState(agentDir, { lastCheckedAt: new Date(now).toISOString() });
	return { checked: true, updated, generatedAt: remote.generatedAt };
}
