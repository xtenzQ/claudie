![CI](https://img.shields.io/github/actions/workflow/status/xtenzq/claudie/ci.yml?branch=main)
![License](https://img.shields.io/github/license/xtenzq/claudie)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5-green)
![React](https://img.shields.io/badge/React-19-blue)
![Kotlin](https://img.shields.io/badge/Kotlin-2.1-purple)

# Claudie

Self-hosted web UI for [Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code) — chat, dynamic workflows, and agent management over your local network.

## Features

- **Chat** — streaming conversation with Claude, session persistence via `--resume`
- **Workflows** — dynamically discovers and runs any command from `.claude/commands/`, each with its own set of allowed tools defined in YAML frontmatter
- **Agents** — full CRUD for `.claude/commands/` and `.claude/agents/` markdown files, plus bulk import via `.zip`
- **Interactive Questions** — replaces `AskUserQuestion` (unsupported in `--print` mode) with an MCP-based flow that renders a rich question UI in the browser

## Architecture

```
Browser ──WebSocket──▶ Spring Boot ──ProcessBuilder──▶ claude CLI (--print)
                      │                                  │
                      │◀──REST──── MCP Server (stdio) ◀──┘
                      │            (ask_user_question)
                      │
                      ├── REST /api/agents     → .claude/commands/*.md
                      ├── REST /api/questions   → in-memory question store
                      └── REST /api/workflow     → file upload
```

## Prerequisites

- **JDK 21** (e.g. Amazon Corretto, Eclipse Temurin)
- **Node.js 22+**
- **Claude Code CLI** installed and authenticated (`claude` available in PATH)

## Quick Start

```bash
git clone https://github.com/xtenzq/claudie.git
cd claudie
```

**1. Build the MCP server:**

```bash
cd mcp-server
npm ci
npm run build
cd ..
```

**2. Start the backend:**

```bash
cd backend
./gradlew bootRun
cd ..
```

**3. Start the frontend:**

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173` in your browser. To access from other devices on your network, use your machine's local IP address.

## Configuration

The backend reads its config from environment variables (with defaults):

| Variable | Default | Description |
|---|---|---|
| `CLAUDE_CLI_PATH` | `claude` | Path to Claude Code CLI binary |
| `CLAUDE_WORKING_DIR` | project root | Working directory for Claude CLI |
| `CLAUDE_UPLOAD_DIR` | `/tmp/claudie-uploads` | Directory for uploaded files |
| `CLAUDE_MCP_SERVER_PATH` | `<project>/mcp-server/dist/index.js` | Path to compiled MCP server |

## Adding Workflows

Create a `.md` file in `.claude/commands/` with optional YAML frontmatter:

```yaml
---
description: Summarize a document
allowed-tools:
  - Read
  - Glob
  - Grep
model: sonnet
---

Summarize the document at $ARGUMENTS, highlighting key points.
```

The workflow will automatically appear as a card on the Workflows page. If `allowed-tools` is specified, only those tools will be available to Claude. If omitted, all tools are allowed.

You can also import workflows from a `.zip` file via the Agents page.

## License

[MIT](LICENSE)
