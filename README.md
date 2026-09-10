# AURIO

**Agentic finance, rendered as an interface.**

AURIO is a read-only market-intelligence prototype: a three-act visual experience, a live specimen of the market engine, and an agent console backed by a persistent local database.

> Status: private beta / research prototype. No trading, custody, transfers, or transaction signing.

## What is inside

- **Three-reality landing** — a botanical origin scene, a dark intelligence layer, and an engineering blueprint, connected by scroll, keyboard navigation, and a persistent interface chrome.
- **The Orchestrated Layer** — a living neural-market tree with a bilateral root mesh, live market traces, and deterministic signal routing.
- **Live market data** — public quotes from CoinGecko with a Binance fallback, cached for 12 seconds and exposed through server-side API routes.
- **Deterministic signals** — momentum, dispersion, sentiment, and volatility derived from observed market data. No fabricated accuracy metrics.
- **Agent Console** — create, inspect, run, pause, resume, and delete agents; execution history is persisted.
- **Scheduler** — a separate worker finds due agents and triggers read-only analysis runs.
- **Wallet connection** — EIP-1193/EIP-6963 injected wallets, with mobile handoff for MetaMask and Coinbase Wallet. AURIO reads the public address and network only. It never requests a seed phrase or a transaction signature.
- **Technical documentation** — `/docs` explains the runtime, APIs, formulas, and constraints.

## Stack

- Next.js 15.5 (App Router), React 19, TypeScript
- Node.js 24 (`node:sqlite` for persistence)
- SVG, CSS, GSAP, React Three Fiber
- Nginx + PM2 + Let's Encrypt on AlmaLinux for deployment
- CoinGecko and Binance public market APIs

## Run locally

Requirements: Node.js 24+, pnpm.

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

Production:

```bash
pnpm build
pnpm start
```

The scheduler runs as a separate process:

```bash
pnpm worker
```

Create the SQLite schema explicitly if needed:

```bash
pnpm db:init
```

The database lives at `data/aurio.db` by default. Override it with `AURIO_DB_PATH`.

## API surface

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/specimen` | Complete engine snapshot |
| `GET` | `/api/market` | Normalized market quotes and regime |
| `GET` | `/api/network` | Root-mesh activity and cluster intensities |
| `GET` | `/api/signals` | Deterministic market signals |
| `GET` | `/api/training` | Signals alias |
| `GET` | `/api/agents` | List agents |
| `POST` | `/api/agents` | Create and validate an agent |
| `GET` | `/api/agents/[id]` | Agent details and latest run |
| `PATCH` | `/api/agents/[id]` | Pause or resume |
| `DELETE` | `/api/agents/[id]` | Soft-delete and stop scheduling |
| `POST` | `/api/agents/[id]/run` | Execute a read-only analysis |
| `GET` | `/api/agents/[id]/runs` | Run history |
| `GET` | `/api/agents/templates` | Built-in templates |

## Project structure

```text
src/app/                 Next.js routes, API handlers, docs, console
src/components/reality/  Landing composition and chrome
src/components/simulator/ Market specimen, tree, root mesh
src/lib/agents/          Agent store, validation, runner, templates
src/lib/specimen-engine  Market engine and snapshot builders
scripts/                 SQLite init and scheduler worker
deploy/                  AlmaLinux setup, PM2 and Nginx configuration
public/                  Specimen artwork and fonts
```

## Deployment

The `deploy/` directory contains an AlmaLinux setup script, a PM2 process file, and an Nginx reverse-proxy template. The deployment target is a single VPS with a persistent disk for SQLite.

Required runtime:

- Node.js 24
- pnpm
- Nginx
- PM2
- A domain with HTTPS

The app has no built-in authentication. If exposed publicly, place access control in front of the whole site (Basic Auth, Cloudflare Access, or a private network). The write APIs must not be public without protection.

## Scope and limitations

- No trading execution, order routing, custody, wallet signing, or fund transfers.
- No generative model is used for agent analysis; agents run deterministic market logic.
- SQLite is single-node and intended for a small tester group.
- Market data is provided by third-party public APIs and may be delayed or unavailable.
- The wallet connection is read-only identity/network context, not authentication.

## License

No open-source license has been granted yet. All rights reserved unless a license is added.
