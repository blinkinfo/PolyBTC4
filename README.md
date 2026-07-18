# PolyBTC

**Trade Polymarket 5-minute BTC Up/Down markets — mobile-first, FOK execution, paper-mode demo.**

PolyBTC is a Progressive Web App (PWA) that connects to the [Polymarket CLOB](https://docs.polymarket.com) to trade Bitcoin Up/Down prediction markets in 5-minute windows. It supports EOA and proxy/smart-contract wallet signing, live order book feeds over WebSocket, Chainlink oracle price verification, and a fully-featured paper trading sandbox for testing strategies risk-free.

---

## Features

- **Live Market Data** — Dual BTC price feeds (Binance + Coinbase) vs Chainlink oracle via WebSocket
- **5-Minute Windows** — Auto-discover the current `btc-updown-5m-{timestamp}` market and the next one
- **FOK Orders Only** — Fill-or-Kill market orders — no partial fills, no open order risk
- **4 Signature Types** — Type 0 (EOA), Type 1 (Gnosis Safe), Type 2 (Proxy), Type 3 (POLY_1271)
- **Paper Trading** — Simulated order book with random-walk price model and fake $1,000 balance
- **End-to-End Encryption** — Private key encrypted with AES-256-GCM (PBKDF2, Web Crypto, IndexedDB)
- **PWA** — Installable on iOS/Android, offline service worker, app-like standalone experience
- **Mobile-First Dark UI** — Inter + JetBrains Mono, FOK badge, live countdown with closing-phase pulse

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | [Next.js 16](https://nextjs.org/) (App Router, Turbopack) |
| State | [Zustand](https://zustand.docs.pmnd.rs/) |
| CLOB | [@polymarket/clob-client-v2](https://www.npmjs.com/package/@polymarket/clob-client-v2) |
| Web3 | [ethers.js v6](https://docs.ethers.org/v6/), [viem](https://viem.sh/) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com/) |
| Charts | [lightweight-charts](https://www.tradingview.com/lightweight-charts/) |

---

## Getting Started

```bash
npm install --legacy-peer-deps
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Paper trading is enabled by default — no wallet or credentials needed. Click the toggle in Settings to switch to live mode and connect a Polymarket wallet.

```bash
# Production build
npm run build
npm start
```

---

## Deploy to Vercel

### One-click

1. Push this repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) and import the repo
3. Vercel auto-detects Next.js — no extra configuration needed
4. The `vercel.json` at the repo root sets the Mumbai region (closest to Polymarket infrastructure), build command, and runtime env vars

### Environment Variables

All public WebSocket/REST endpoints are pre-configured in `vercel.json`. No secrets are required — private keys are stored client-side in IndexedDB and never leave the browser.

---

## Architecture

```
polybtc/
  src/
    app/                    # Next.js App Router
    components/
      market/               # MarketLifecycle (phases, countdown, prices)
      positions/            # PositionsList, OrderManager
      trading/              # TradePanel (FOK buttons, amount selector)
      ui/                   # Badge, Skeleton, Toast
      wallet/               # WalletConnect (key input, sig type, paper toggle)
    lib/
      exchange/             # Binance + Coinbase WebSocket feeds
      paper/                # Paper trading engine (random walk, fills)
      polymarket/           # CLOB client, orders, signing, wallet, market-discovery
      storage/              # IndexedDB + Web Crypto secure key storage
      constants.ts          # Types, endpoints, sig type labels
      utils.ts              # Formatters, lifecycle, slug utilities
    store/                  # Zustand stores (market, wallet, trade, ui)
  public/                   # PWA manifest, service worker, icons
  vercel.json               # Vercel deployment config
  next.config.ts            # Standalone output, security headers
```

---

## License

MIT

---

Requested by Priyank via Nebula
