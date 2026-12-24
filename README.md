<p align="center">
  <a href="https://beatapi.io/lyria-api">
    <img src="assets/banner.svg" alt="Lyria 4 API n8n Node and Workflow by BeatAPI" width="100%" />
  </a>
</p>

# Lyria 4 API for n8n — Community Node + Native HTTP Workflow (by BeatAPI)

[![CI](https://github.com/BeatAPI/n8n-nodes-lyria-4/actions/workflows/ci.yml/badge.svg)](https://github.com/BeatAPI/n8n-nodes-lyria-4/actions/workflows/ci.yml)
[![Powered by BeatAPI](https://img.shields.io/badge/Powered%20by-BeatAPI-7c3aed?style=flat-square)](https://beatapi.io/lyria-api)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

**[Lyria 4 API Page](https://beatapi.io/lyria-api) · [Audio API Docs](https://beatapi.io/docs/audio-api/lyria) · [Pricing](https://beatapi.io/pricing) · [Get API Key](https://beatapi.io/dashboard/apikeys) · [API Client](https://github.com/BeatAPI/lyria-4-api) · [MCP Server](https://github.com/BeatAPI/lyria-4-mcp) · [Awesome Prompts](https://github.com/BeatAPI/awesome-lyria-4-prompts)**

**Lyria 4 API** integration for **n8n** — shipping both a full-featured **n8n Community Node** (`n8n-nodes-lyria-4`) and a **zero-install native HTTP workflow JSON** (`workflows/lyria-4-native-http-workflow.json`) that works on **n8n Cloud** and self-hosted n8n without installing any custom packages.

> **Beta route notice:** Lyria is served via a Beta / third-party route on BeatAPI Audio API (`POST https://api.beatapi.io/v1/audios/tasks`). Failed tasks are never billed (100% automatic refund).

## Option A — Zero-Install Native HTTP Workflow (Works on n8n Cloud)

1. Download [`workflows/lyria-4-native-http-workflow.json`](workflows/lyria-4-native-http-workflow.json).
2. In n8n, open **Workflows → Import from File**.
3. Attach a standard **HTTP Bearer Auth** credential with your key from [beatapi.io/dashboard/apikeys](https://beatapi.io/dashboard/apikeys) to **Create song** and **Get task**.
4. Edit **Song settings** (`prompt`, `lyrics`, `bpm`, `BEATAPI_MODEL`) and click **Execute Workflow**.

Built-in reliability features:
- Sends `Idempotency-Key` per execution so 429/5xx retries never double-bill.
- Never sends `duration` on `lyria-4` `generate` (Lyria 4 plans sections and 1–3 minute song length itself).
- Respects `poll_after_seconds` / `Retry-After` headers with a bounded deadline and returns `task_id`, `audio_url` (48 kHz M4A), `image_url`, `lyrics`, and `duration`.

## Option B — Community Node (`BeatAPI Lyria 4`)

Covers all 6 Lyria 4 actions plus polling on one node:

| Operation | Price (`lyria-4`) | Description |
| --- | --- | --- |
| **Generate Song** | **$0.08/call** | Full 48 kHz stereo song (M4A + WAV + cover art + sung lyrics). |
| **Extend Song** | **$0.08/call** | Continue an existing song or uploaded instrumental from `continue_at` (adds up to 164s). |
| **Replace Section** | **$0.08/call** | Rewrite `[section_start, section_end]` in place. |
| **Cover / Translate** | **$0.08/call** | **Lyria 4 exclusive:** switch genre or translate lyrics on the same melody (`strength` 0–1). |
| **Upload Instrumental** | **$0.01/call** | **Lyria 4 exclusive:** register a public HTTPS instrumental (no vocals yet). |
| **Generate Lyrics** | **$0.02/call** | Write structured lyrics + style prompt with no audio. |
| **Get Task Result** | Free | Poll `GET /v1/tasks/{task_id}`. |

Also includes [`workflows/quickstart-workflow.json`](workflows/quickstart-workflow.json) for instant import.

## Local Build & Verification

```bash
npm ci
npm test
```

## Pricing & Docs

- **Lyria 4 API:** [beatapi.io/lyria-api](https://beatapi.io/lyria-api)
- **Audio API Contract:** [docs.beatapi.io/audio-api/lyria](https://beatapi.io/docs/audio-api/lyria) · [docs.beatapi.io/audio-api](https://beatapi.io/docs/audio-api)
- **Live Pricing:** [beatapi.io/pricing](https://beatapi.io/pricing)
- **Hosted MCP:** [beatapi.io/mcp](https://beatapi.io/mcp)

## License

MIT — see [LICENSE](LICENSE).
