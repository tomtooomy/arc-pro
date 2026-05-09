# Arc.pro — Programmable Money L1, Supercharged

A way more badass demo of [Arc Network](https://docs.arc.network), built from `docs.arc.network/llms.txt`. Successor to [`arc-site`](../arc-site) — same zero-build philosophy, but with **Three.js**, **viem**, **live RPC**, an **AI agent**, and a **Cmd+K** palette.

## What's new vs arc-site

| | arc-site (kemarin) | **arc.pro (sekarang)** |
| --- | --- | --- |
| Hero | 5 CSS variants | **WebGL globe** with 1100 nodes + arcing CCTP-style links |
| Wallet | EIP-1193 connect | EIP-1193 + auto-add Arc Testnet, balance polling |
| Network info | Static cards | **Live RPC dashboard** — latest blocks, sparkline of block-time, gas in USDC |
| App Kit | Unified-balance simulator | **Swap** (live FX) · **Bridge** (CCTP burn→attest→mint) · **Send** (real `eth_sendTransaction`) |
| AI | — | **AI Agent playground** — natural language → parsed intent → plan → execute |
| Explorer | — | **Mini explorer** — paste tx / address / block, parses via RPC |
| Code | — | **viem playground** — 6 snippets, run live |
| UX | — | **Cmd+K palette**, **5 themes**, **EN/ID i18n**, toast system, sound FX, top loading bar |
| Build step | None | **None** (ESM via importmap) |

## Quick start

```bash
cd arc-pro
python3 -m http.server 8080
# open http://localhost:8080
```

## Network

| Field | Value |
| --- | --- |
| Network | Arc Testnet |
| Chain ID | `5042002` (`0x4CF7D2`) |
| RPC | `https://rpc.testnet.arc.network` |
| Native gas | **USDC** (6 decimals) |
| Explorer | https://testnet.arcscan.app |
| Faucet | https://faucet.circle.com |

The Connect button auto-adds Arc Testnet via `wallet_addEthereumChain`.

## Project layout

```
arc-pro/
├── index.html              # markup + importmap
├── styles.css              # theme tokens + glass + animations
├── app.js                  # entrypoint, wires modules
├── modules/
│   ├── ui.js               # toast / beep / fmt
│   ├── i18n.js             # EN/ID toggle
│   ├── globe.js            # Three.js particle globe
│   ├── rpc.js              # JSON-RPC helpers
│   ├── wallet.js           # EIP-1193 + Arc Testnet auto-add
│   ├── dashboard.js        # live blocks + sparkline
│   ├── widgets.js          # Swap / Bridge / Send
│   ├── agent.js            # NL parser + plan/run
│   ├── explorer.js         # tx/address/block lookup
│   ├── playground.js       # viem snippet runner
│   └── cmdk.js             # ⌘K command palette
└── README.md
```

## AI Agent — supported intents

```
swap 100 USDC to EURC
bridge 50 USDC from base to arc
send 1 USDC to 0xdEaD…dEaD
show my balance
latest block
gas
```

Parser is regex-based (no LLM), but the architecture is ready: swap `parse()` in `modules/agent.js` for an LLM call and you get the full pipeline.

## Caveats

- FX rate for EURC pulled from `frankfurter.app` (free, no key). Falls back to a constant if offline.
- Swap and Bridge are simulated. Send is a real `eth_sendTransaction` against Arc Testnet — needs a funded wallet.
- Live RPC polls every 3s. If `rpc.testnet.arc.network` is offline, the dashboard shows "offline".

## Credits

- Source: <https://docs.arc.network/llms.txt>
- Libraries: [Three.js](https://threejs.org), [viem](https://viem.sh), TailwindCSS (CDN)

MIT.
