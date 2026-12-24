# Stylistic Hub

**A style editor for Spanish-language writers that lives on your own computer.** Stylistic Hub installs the Stylistic add-in into Microsoft Word, runs the local server that reads your text with the AI model you sign in to, and returns its suggestions to Word as track changes and comments you accept or reject one by one.

[![Latest release](https://img.shields.io/github/v/release/Disble/stylistic-hub?include_prereleases&label=release)](https://github.com/Disble/stylistic-hub/releases)
![Platform: Windows 10/11](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4)
![Status: beta](https://img.shields.io/badge/status-beta-orange)

---

## Contents

- [What it does](#what-it-does)
- [Install](#install)
- [How it works](#how-it-works)
- [Connect an AI agent (MCP)](#connect-an-ai-agent-mcp)
- [Develop](#develop)
- [Documentation](#documentation)
- [Project status](#project-status)

## What it does

| For | Feature |
|---|---|
| Writing | **Analyze and suggest** in Word: select text, and the corrections arrive as track changes and comments, never as silent edits. |
| Writing | **Profiles**: describe your style and your preferences with Pi, by text, pictures or voice, so the corrector follows them. |
| Writing | **Progress**: what you accept each week, suggestions per 1,000 words and by category. |
| Setup | **One install**: the hub installs, updates and rolls back the Word add-in and its own server from a signed catalog. |
| Setup | **Your model, your account**: sign in to a model provider with a subscription or an API key; choose a model for every step of the analysis. |
| Developers | **Metrics, Datasets and Experiments** (off by default, in *Settings → Developer*): what each analysis cost, the recorded analyses, and an AI agent that replays them with a changed prompt and compares the result with what you accepted and rejected. |

Your documents stay on your computer. The only text that leaves it is the passage being analyzed, sent to the model provider you signed in to.

## Install

**You need:** Windows 10 or 11 (x64), Microsoft Word for Windows, and an account with a model provider.

1. Download `StylisticHub-Setup-<version>.exe` from [Releases](https://github.com/Disble/stylistic-hub/releases).
2. Run it. The installer is not code-signed yet, so Windows SmartScreen may ask you to confirm (*More info → Run anyway*). It installs for your user only and needs no administrator rights.
3. Follow **Home** in the hub: it shows the next step until everything is ready (sign in to a provider, install the Word add-in).
4. Open a document in Word, open **Stylistic** from the Home tab, select a passage and press **Analizar y sugerir** in the task pane.

## How it works

```mermaid
flowchart LR
  Word["Word<br/>Stylistic task pane"] -- "HTTPS + token" --> Server
  subgraph Hub["Stylistic Hub (your computer)"]
    App["Desktop app<br/>setup, profiles, progress"]
    Server["Local server<br/>API v1, durable workflows, SQLite"]
    App --> Server
  end
  Server -- "one passage at a time" --> Model[("Model provider")]
  Agent["AI agent<br/>(optional, MCP)"] -- "HTTPS + agent token" --> Server
```

- The server listens on `https://localhost:41730`, on your computer only, with a certificate from its own local authority.
- Analyses run as durable workflows: a restart of the hub does not lose them.
- Details: [architecture](docs/architecture.md).

## Connect an AI agent (MCP)

The hub's local server is a [Model Context Protocol](https://modelcontextprotocol.io) server. Any MCP-capable agent (Claude Code, Codex, Cursor, VS Code, Claude Desktop, and others) can read the record of your analyses and, with *Datasets and experiments* on, run experiments whose cards appear in the hub. The agent can plan a test but never start one: only the button in the hub spends model tokens.

### Before you start

1. Open the hub and turn on **Settings → Developer → Datasets and experiments**.
2. Keep the hub running while the agent works.

### What every agent needs

| Setting | Value |
|---|---|
| Transport | Streamable HTTP |
| URL | `https://localhost:41730/api/v1/observability/mcp` |
| Header | `Authorization: Bearer <token>` |
| Token | The content of `%APPDATA%\stylistic-hub\agent-token`, written by the hub at each start |

The agent token reaches the record and the experiments only, nothing else of the hub. Never paste it into a file that is committed to git.

### Option A: agents that take an HTTP server with headers

Most agents read an `mcpServers` block. Put the token in the header:

```json
{
  "mcpServers": {
    "stylistic-hub": {
      "type": "http",
      "url": "https://localhost:41730/api/v1/observability/mcp",
      "headers": { "Authorization": "Bearer <token>" }
    }
  }
}
```

**Claude Code** can read the token at each connection instead of storing it, with `headersHelper` (in `.mcp.json` or the user configuration):

```json
{
  "mcpServers": {
    "stylistic-hub": {
      "type": "http",
      "url": "https://localhost:41730/api/v1/observability/mcp",
      "headersHelper": "powershell -NoProfile -Command \"'{' + [char]34 + 'Authorization' + [char]34 + ':' + [char]34 + 'Bearer ' + (Get-Content -Raw (Join-Path ([Environment]::GetFolderPath('ApplicationData')) 'stylistic-hub\\agent-token')).Trim() + [char]34 + '}'\""
    }
  }
}
```

### Option B: agents that only run local (stdio) servers

Use [`mcp-remote`](https://www.npmjs.com/package/mcp-remote) as a bridge. It needs Node.js:

```json
{
  "mcpServers": {
    "stylistic-hub": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://localhost:41730/api/v1/observability/mcp",
        "--transport", "http-only",
        "--header", "Authorization: Bearer ${STYLISTIC_AGENT_TOKEN}"
      ],
      "env": {
        "STYLISTIC_AGENT_TOKEN": "<token>",
        "NODE_EXTRA_CA_CERTS": "C:\\Users\\<you>\\AppData\\Roaming\\stylistic-hub\\certs\\ca.pem"
      }
    }
  }
}
```

### Check the connection

1. Restart or reconnect the agent so it reads the tool list again; the experiment tools appear only while the switch is on.
2. Ask it to list the experiments of `stylistic-hub`.
3. In the hub, **Settings → Developer** shows **Connected** once the agent has called.

| Problem | Cause and fix |
|---|---|
| `401 Unauthorized` | The header is missing or the token is old. Copy `agent-token` again: the hub rewrites it when its own token changes. |
| Certificate or TLS error | The agent does not use the Windows certificate store. Point it at `%APPDATA%\stylistic-hub\certs\ca.pem` (for Node.js agents, `NODE_EXTRA_CA_CERTS`). |
| Connection refused | The hub is closed, or its server is still starting. |
| Only read tools, no experiments | *Datasets and experiments* is off, or the agent connected before you turned it on. Reconnect it. |

Every tool, route and limit: [API v1, for agents](docs/api.md#for-agents-the-mcp-endpoint).

## Develop

**You need:** Windows 10/11 x64, [Bun](https://bun.com) 1.4+, and Node 24.15+ for the tools that call `node`.

```powershell
git clone https://github.com/Disble/stylistic-hub.git
cd stylistic-hub
bun install      # dependencies and git hooks
bun run dev      # the hub with hot reload
bun run check    # format, lint, typecheck and tests: run before every push
```

- A plain `bun run dev` runs the **installed** server component, not your backend changes. To run your backend, build it and point the hub at it: `bun run build:server`, then `bunx electron-vite dev -- --server out/server`. Close the hub before rebuilding.
- `bun run ui:preview` serves the real screens over invented data at `http://localhost:5199/`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org); hooks run lint, typecheck and the coverage gate on each commit.
- Branches follow Git Flow: work on `dev`, releases from `main` ([Git Flow](docs/git-flow.md)).

Every command, the hooks and the testing rules: [development](docs/development.md). AI coding agents start with [`AGENTS.md`](AGENTS.md).

## Documentation

| Read | To learn |
|---|---|
| [Architecture](docs/architecture.md) | The system as a whole and the backend's design. |
| [API v1](docs/api.md) | The HTTP contract, its scopes and the MCP endpoint. |
| [Add-in contract](docs/addin-contract.md) | What an add-in build must give the hub. |
| [Development](docs/development.md) | Requirements, commands and hooks. |
| [Git Flow](docs/git-flow.md) | Branches and releases. |
| [Signed releases](docs/signed-releases.md) and [keys](docs/keys.md) | How components are signed and verified. |
| [ADR 0001: component delivery](docs/adr/0001-component-delivery.md) | Why the hub installs and updates its own server and modules. |
| [Roadmap](docs/roadmap.md) | Milestones reached and what comes next. |
| [Changelog](CHANGELOG.md) | What changed in each hub release. |

## Project status

Stylistic Hub is in **beta**: stable releases of the hub and its server are published from `main`, and test releases (`-beta.N`) from `dev`. Windows is the only platform. The Word add-in lives in its own repository, `stylistic-addon`, and reaches users through the hub's signed catalog.

Third-party software and its licenses: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
