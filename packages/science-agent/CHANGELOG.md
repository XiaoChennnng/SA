# Changelog

## [Unreleased]

### Added

- New `/update` command checks the published SA release and installs the latest version through the active package manager after you confirm. `/update models` downloads the newest model catalog from the repository into the SA config directory and applies it on the next start, so the model list can be refreshed without updating SA.
- The `modelDataAutoRefresh` setting (default off) checks the published model catalog once a day at interactive startup and downloads a newer catalog in the background. Downloaded models apply on the next start, and `--offline`/`SA_OFFLINE` disables the check. A scheduled GitHub workflow also regenerates the committed catalog and opens a pull request when providers publish changes.

### Changed

- Refreshed the bundled model catalog from upstream provider listings and updated provider tests to current model IDs.

### Fixed

- The OAuth sign-in success and error pages now show the SA pixel S logo instead of the upstream Pi logo.

## [0.1.2-1030] - 2026-11-07

### Added

- **OpenAI (custom)** and **Anthropic (custom)** login now accepts a comma-separated model ID list. IDs that exist in the bundled catalog reuse their metadata; arbitrary names create custom models with conservative defaults, so these endpoints are no longer limited to the two vendors' official models.
- After logging into a custom provider, SA selects the first entered model when the bundled default is unavailable.
- `install.sh` and `install.ps1` now fall back to GitHub acceleration mirrors when the direct release download fails. Set `SA_GITHUB_MIRROR` to choose a prefix, or `SA_NO_MIRROR=1` to disable the fallback.

### Fixed

- Updated `minimatch` to 11.0.5 to address GHSA-g3hv-75wg-m249, fixing the scheduled npm audit workflow.

## [0.1.1-1029] - 2026-10-28

### Changed

- System prompt and tool descriptions are more concise, reducing per-request prompt tokens by roughly 15% in the default configuration without changing tool behavior.

### Fixed

- Updated `undici` to 8.12.3 to address upstream security advisories in the HTTP client.
- `install.ps1` detects the Windows architecture from `PROCESSOR_ARCHITECTURE`, fixing the null `RuntimeInformation.OSArchitecture` error in Windows PowerShell 5.1 on Windows 11.

## [0.1.1] - 2026-10-27

### Added

- `/login` now offers **OpenAI (custom)** and **Anthropic (custom)**. Each asks for a base URL and API key so the official protocol can run through a proxy or gateway. The base URL is stored with the credential, and `/logout` removes both.

## [0.1.0] - 2026-10-27

Initial SA (Science Agent) release, based on Pi.

### Added

- Rebranded the project as SA (Science Agent), with the `sa` CLI and configuration under `~/.sa/agent`.
- Built-in research tools: `paper_search` (arXiv, OpenAlex, Semantic Scholar, Crossref, PubMed, Europe PMC, OpenAIRE, DOAJ, HAL, Wanfang, CNKI/NSTL), `paper_read`, `citation`, `latex_build`, `python_run`, `paper_write`, `research_files`, `web_search`, `web_extract`, `web_search_domains`, and `ask_user`.
- Markdown research knowledge base (`research.md`) for papers, notes, experiments, and citations, with workspace-derived storage.
- Workspace memory extension: SA can maintain `AGENTS.md` (project conventions) and `MEMORY.md` (project preferences); `MEMORY.md` is injected before each run in local and SSH workspaces.
- SSH remote workspaces (`/ssh`) with key, ssh-agent, and password authentication; research storage stays local.
- `/research` configuration and `/doctor` environment checks.

### Changed

- Research storage follows the active workspace. In SSH workspaces research files stay remote, while the knowledge base, cache, and work directory stay local.
- Replaced the SQLite research store with plain Markdown.
- Removed upstream online services: no update checks, telemetry, Radius gateway, session sharing, or hosted model catalog.

### Removed

- Pi branding, upstream changelog history, and upstream-only CI workflows and links.
