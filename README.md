# Bridger Search

> **⚠️ Disclaimer: This project is for educational and research purposes only. Not intended for production use. No maintenance planned.**

A professional cross-chain transaction analysis tool built for blockchain analysts. Trace fund flows across chains by matching transactions within time windows and amount ranges using the Arkham Intelligence API.

![React](https://img.shields.io/badge/React-19-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Vite](https://img.shields.io/badge/Vite-6-purple) ![License](https://img.shields.io/badge/License-MIT-green)

## Screenshot

![Bridger Search](image/screenshot.png)

## Overview

Bridger Search helps blockchain analysts trace cross-chain fund movements by searching for correlated transactions based on time proximity and amount similarity.

**Two core modes:**

- **Forward** — Given a pre-bridge transaction, find where the funds went after bridging
- **Reverse** — Given a post-bridge transaction, trace back to the original funding source

## Workflow

### 1. Input

Enter one or more transaction groups (up to 3 for cross-comparison). For each group, provide:
- **Time + Amount** — manually enter the transaction time and USD amount
- **Tx Hash** (optional) — paste a transaction hash to auto-extract time, amount, and chain

### 2. Search

The tool queries the Arkham transfers API within a configurable time window (±N minutes), filtering by amount range adjusted for bridge fees. Results are fetched with up to 100 records per page.

### 3. Analyze

- **Multi-dimensional filtering** — Filter results by chain, phase (before/after), From/To entity labels, token type, risk level, amount range, and free-text search
- **Fund flow graph** — Click any address that appears multiple times to view a visual SVG graph showing how funds flow between addresses in the dataset
- **Address activity** — Click any address to query its recent transactions (±5/10/30/60 min) around the transaction time
- **Cross-group matching** — When using multiple groups, common addresses are automatically detected and highlighted
- **Risk scoring** — Each transaction is scored 0-100 based on entity labels, address characteristics, and cross-group correlation

### 4. Determine

Confirm the fund flow direction by examining the destination address's transaction profile and comparing pre/post-bridge behavior patterns. This step requires manual analysis and domain expertise.

For faster tracing, you can extend this tool via MCP (Model Context Protocol) to let an AI agent fetch data and follow the chain automatically — build your own prompt templates for downstream tracing.

## Quick Start

```bash
# Clone
git clone https://github.com/imK3/bridger-search.git
cd bridger-search

# Set up Arkham auth
cp config.example.json config.json
# Edit config.json — extract cookie, x-payload, x-timestamp
# from browser DevTools while logged into intel.arkm.com

# Start the CORS proxy
node proxy.js

# In another terminal, start the frontend
cd bridger-app
npm install
npm run dev

# Open http://localhost:5173
```

## Authentication

This tool uses **your own** Arkham Intelligence session credentials. No data passes through any third-party server.

Extract from browser DevTools (Network tab → any request to `api.arkm.com`):

| Field | Where to find |
|-------|---------------|
| `cookie` | Request Headers → Cookie |
| `xPayload` | Request Headers → x-payload |
| `xTimestamp` | Request Headers → x-timestamp |

## Features

| Feature | Description |
|---------|-------------|
| Forward / Reverse modes | Trace funds in both directions with fee-adjusted amount matching |
| Multi-group comparison | Compare up to 3 transaction groups, detect shared addresses |
| Tx hash parsing | Auto-extract chain, time, amount from transaction hash (supports token transfers and native transfers) |
| Risk scoring | 0-100 score based on entity labels, address patterns, cross-group correlation |
| Fund flow graph | Interactive SVG graph with draggable nodes, animated flow indicators, click-to-copy |
| Address activity | Query any address's transactions around the reference time via Arkham API |
| Advanced filters | Chain, phase, From/To entity labels (searchable multi-select), token type, risk level, amount range, sort |
| Search history | Saved to IndexedDB — reload cached results or re-search with same parameters |
| Export | CSV / JSON export of search results |
| Noise cleaning | Remove high-frequency addresses and their associated transactions |
| Timezone support | Switch between local time and UTC |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript |
| Build | Vite 6 |
| Styling | TailwindCSS 4 + DM Sans |
| UI Components | Radix UI + cmdk |
| State Management | Zustand |
| Persistence | Dexie.js (IndexedDB) |
| Routing | React Router 7 |
| Icons | Lucide React |
| Proxy | Node.js (zero dependencies) |
| API | Arkham Intelligence |

## Project Structure

```
bridger-search/
├── proxy.js                # CORS proxy → localhost:3456
├── config.json             # Auth credentials (gitignored)
├── config.example.json     # Template
└── bridger-app/            # React + TypeScript frontend
    └── src/
        ├── services/       # API client, search engine, risk scorer, hash parser
        ├── stores/         # Zustand stores (search, results, filters, config)
        ├── components/     # UI — layout, search inputs, result cards, filters, detail panels
        ├── db/             # IndexedDB via Dexie (search history, result cache)
        ├── types/          # TypeScript definitions
        ├── constants/      # Chain config, service category sets
        └── utils/          # Formatting, dedup, export, toast notifications
```

## Extending with AI

This tool provides the data retrieval and visualization layer. For automated downstream tracing, consider:

1. Build an MCP server that wraps the Arkham API
2. Create prompt templates that describe your tracing methodology
3. Let an AI agent (e.g., Claude) iteratively query addresses and follow the fund chain
4. Feed results back into Bridger Search for visualization

## 🍜 Buy Me a Bowl of Noodles

If this tool saved you some hours of manual tracing, you can send me a little something to keep the late-night debugging sessions fueled. No pressure — stars are free and equally appreciated ⭐

**ETH/EVM:** `0x6dd5D3b87aAC6E0CB31F74248451D7536001f0c3`

<img src="image/eth_address.gif" width="200" alt="ETH Donation QR" />

## License

MIT — For educational and research purposes only.
