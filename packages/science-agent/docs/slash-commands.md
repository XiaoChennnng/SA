# Slash commands

Type `/` in SA's terminal editor to search the commands available in the current session. This page lists the built-in commands in the current SA release.

Extensions, prompt templates, and skills can add commands. The command menu in SA is therefore the exact reference for the resources loaded in your session.

## Models and settings

| Command | Description |
|---|---|
| `/settings` | Open settings |
| `/research [status\|set <field> <value>\|clear <field>]` | Configure research and web APIs, Chinese sources, workspace path, and tool commands; API fields link to their key pages |
| `/model [provider/model]` | Select a model |
| `/thinking [level]` | Set the thinking level |
| `/scoped-models` | Configure the models used by interactive cycling |
| `/login [provider]` | Add provider authentication |
| `/logout` | Remove provider authentication |
| `/llama` | Manage models on the configured llama.cpp router |

## Sessions and context

| Command | Description |
|---|---|
| `/new` | Start a new session |
| `/resume` | Switch to another saved session |
| `/name [name]` | Set the session display name, or show the current name when omitted |
| `/session` | Show current session information and statistics |
| `/tree` | Navigate the session tree |
| `/fork` | Create a new session from an earlier user message |
| `/clone` | Duplicate the current session at its current position |
| `/compact [instructions]` | Compact the current context, optionally with custom instructions |
| `/import <path>` | Import and resume a JSONL session |

## Export

| Command | Description |
|---|---|
| `/copy` | Copy the last assistant message |
| `/export [path]` | Export the session as HTML or JSONL |
| `/bug [description]` | Write a local bug report archive |

Review a session before exporting it. Sessions can contain prompts, tool arguments, command output, file contents, and credentials exposed during the conversation.

## Workspace and diagnostics

| Command | Description |
|---|---|
| `/doctor [quick\|network]` | Ask SA to inspect the current local or SSH workspace and report missing dependencies. `quick` runs the built-in detector without an extra model turn; `network` also checks API reachability |
| `/ssh [user@host:/path\|password user@host:/path\|use <profile>\|status\|test\|disconnect]` | Use a remote Linux/macOS directory over SSH as the workspace. Supports key/agent and masked password prompts. See [SSH remote workspace](remote-workspace.md) |

## Runtime and project

| Command | Description |
|---|---|
| `/trust` | Save a project trust decision for future SA processes |
| `/mcp` | Manage MCP servers: sign in, reconnect, enable or disable, and change exposure |
| `/reload` | Reload keybindings, extensions, skills, templates, themes, and context files |
| `/hotkeys` | Show active keyboard shortcuts |
| `/changelog` | Show changelog entries |
| `/update [models]` | `/update` checks the published SA release and installs the latest version after confirmation. `/update models` downloads the newest model catalog into the SA config directory and applies it on the next start, so new models appear without updating SA |
| `/quit` | Quit SA |

Set `modelDataAutoRefresh` to `true` to run the catalog check automatically once a day at interactive startup. Downloaded models still apply on the next start, and `--offline`/`SA_OFFLINE` disables the check.

## Commands added by resources

- Extensions can register commands with their own arguments and completion behavior.
- Each prompt template is available under its template name.
- Skills are available as `/skill:name` when skill commands are enabled.

Use `/reload` after adding or changing a discovered command resource. See [Extensions](extensions.md), [Prompt Templates](prompt-templates.md), and [Skills](skills.md) for their loading and naming rules.
