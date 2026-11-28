import type { Metadata } from "next";
import "./docs.css";

export const metadata: Metadata = {
  title: "AURIO — Technical Documentation",
  description:
    "Technical specification for the AURIO agentic finance stack: market observations, deterministic signals, Alpha agent runtime, persistent records and API reference.",
};

export default function DocsPage() {
  return (
    <div className="docs">
      <header className="docs-header">
        <div className="docs-header-left">
          <a className="docs-brand" href="/">
            AURIO
          </a>
          <p className="docs-header-kicker">TECHNICAL SPECIFICATION / 01</p>
        </div>
        <nav className="docs-header-nav" aria-label="AURIO documentation navigation">
          <a href="/">LANDING</a>
          <a href="/app">AGENT CONSOLE</a>
          <a className="is-active" href="/docs" aria-current="page">
            DOCS
          </a>
        </nav>
      </header>

      <div className="docs-shell">
        <aside className="docs-toc" aria-label="Documentation contents">
          <p className="docs-toc-title">CONTENTS</p>
          <ol>
            <li><a href="#introduction">01 / Introduction</a></li>
            <li><a href="#architecture">02 / System Architecture</a></li>
            <li><a href="#intelligence-tree">03 / The Intelligence Tree</a></li>
            <li><a href="#deployment">04 / Agent Deployment</a></li>
            <li><a href="#stack">05 / The AURIO Stack</a></li>
            <li><a href="#memory">06 / Memory &amp; Orchestration</a></li>
            <li><a href="#security">07 / Security &amp; Execution</a></li>
            <li><a href="#api">08 / API Reference</a></li>
          </ol>
          <div className="docs-toc-meta">
            <span>STATUS / READ-ONLY ALPHA</span>
            <span>REVISION / 2026.12</span>
          </div>
        </aside>

        <article className="docs-content">
          <header className="docs-hero">
            <p className="docs-kicker">AURIO / WEB3-NATIVE AGENTIC FINANCE</p>
            <h1>
              The system,
              <br />
              <em>documented.</em>
            </h1>
            <p className="docs-abstract">
              AURIO is a Web3-native agentic finance stack for deploying and
              operating financial analysis agents. This document describes the
              implemented Alpha research path: sourced market observations,
              deterministic signal calculations, bounded agent runs, persistent
              records and the API surface that connects them.
            </p>
            <div className="docs-hero-meta">
              <span>MODE / READ-ONLY</span>
              <span>RUNTIME / LOCAL</span>
              <span>DATA / PUBLIC MARKET OBSERVATIONS</span>
            </div>
          </header>

          <section id="introduction" className="docs-section">
            <p className="docs-section-index">01 / INTRODUCTION</p>
            <h2>What AURIO is building.</h2>
            <p>
              AURIO is designed as a coordinated environment for financial
              analysis agents. Its product thesis is that intelligence should be
              inspectable: an agent should show the market observations it used,
              the deterministic calculations it applied, the configuration that
              governed a run, and the record of what it produced.
            </p>
            <p>
              The current implementation is deliberately bounded. It includes a
              real public-market data adapter, a deterministic signal layer, an
              Alpha market analyst, a persistent run store and a local scheduler.
              It does not include trading execution, wallet authentication,
              onchain settlement, large-language-model memory or a multi-agent
              runtime. Those capabilities are described below only where they are
              actual, planned or absent.
            </p>
            <div className="docs-callout">
              <span className="docs-callout-label">SCOPE</span>
              <p>
                Web3-native describes the intended operating context of the
                stack. The present build is a local, read-only research prototype.
                A connected wallet is not used for authentication or execution.
              </p>
            </div>
          </section>

          <section id="architecture" className="docs-section">
            <p className="docs-section-index">02 / SYSTEM ARCHITECTURE</p>
            <h2>From observation to an inspectable record.</h2>
            <p>
              The system separates data acquisition, signal interpretation,
              agent execution, persistence and evaluation. Each boundary is
              explicit so that a result can be traced back to an observation and
              a configuration.
            </p>

            <figure className="docs-figure">
              <div className="docs-figure-head">
                <span>FIG. 01</span>
                <span>DETERMINISTIC ANALYSIS PIPELINE</span>
              </div>
              <svg
                className="docs-diagram"
                viewBox="0 0 1000 190"
                role="img"
                aria-label="Pipeline: market data, signal processing, agent runtime, persistent records, evaluation"
              >
                <defs>
                  <marker
                    id="docs-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M0 0L10 5L0 10Z" fill="currentColor" />
                  </marker>
                </defs>
                <g className="docs-diagram-lines">
                  <path d="M168 92H206" markerEnd="url(#docs-arrow)" />
                  <path d="M348 92H386" markerEnd="url(#docs-arrow)" />
                  <path d="M528 92H566" markerEnd="url(#docs-arrow)" />
                  <path d="M708 92H746" markerEnd="url(#docs-arrow)" />
                  <path d="M20 142H900" strokeDasharray="2 6" />
                </g>
                <g className="docs-diagram-node">
                  <rect x="20" y="62" width="148" height="62" />
                  <text x="32" y="83">01 / MARKET DATA</text>
                  <text x="32" y="101">COINGECKO / BINANCE</text>
                  <text x="32" y="115">12s CACHE</text>
                </g>
                <g className="docs-diagram-node">
                  <rect x="206" y="62" width="142" height="62" />
                  <text x="218" y="83">02 / SIGNALS</text>
                  <text x="218" y="101">DETERMINISTIC</text>
                  <text x="218" y="115">f(x; θ)</text>
                </g>
                <g className="docs-diagram-node">
                  <rect x="386" y="62" width="142" height="62" />
                  <text x="398" y="83">03 / RUNTIME</text>
                  <text x="398" y="101">ALPHA AGENT</text>
                  <text x="398" y="115">BOUNDED RUNS</text>
                </g>
                <g className="docs-diagram-node">
                  <rect x="566" y="62" width="142" height="62" />
                  <text x="578" y="83">04 / RECORDS</text>
                  <text x="578" y="101">SQLITE</text>
                  <text x="578" y="115">RUNS + FINDINGS</text>
                </g>
                <g className="docs-diagram-node">
                  <rect x="746" y="62" width="154" height="62" />
                  <text x="758" y="83">05 / EVALUATION</text>
                  <text x="758" y="101">HISTORY + API</text>
                  <text x="758" y="115">MANUAL INSPECTION</text>
                </g>
                <g className="docs-diagram-notes">
                  <text x="20" y="163">OBSERVED STATE</text>
                  <text x="206" y="163">TRANSPARENT CALCULATION</text>
                  <text x="566" y="163">PERSISTENT ARTIFACT</text>
                </g>
              </svg>
              <figcaption>
                Figure 01. The implemented path. Evaluation is currently
                inspection through saved runs and the API; there is no automated
                model-scoring layer.
              </figcaption>
            </figure>

            <div className="docs-two-col">
              <div>
                <h3>Market data</h3>
                <p>
                  BTC, ETH and SOL observations are fetched from CoinGecko, with
                  Binance as a fallback. Quotes are cached for twelve seconds.
                  Each response exposes its provider, fetch timestamp and whether
                  the observation is live.
                </p>
              </div>
              <div>
                <h3>Signal processing</h3>
                <p>
                  Indicators are deterministic functions of the observed prices,
                  changes and volumes. They are not predictions and do not
                  involve a trained model.
                </p>
              </div>
              <div>
                <h3>Agent runtime</h3>
                <p>
                  The Alpha analyst applies configured thresholds to selected
                  symbols during a run. A run either succeeds with a structured
                  report or fails explicitly; fallback data is never presented as
                  a successful live observation.
                </p>
              </div>
              <div>
                <h3>Persistence</h3>
                <p>
                  Agents and runs are stored in SQLite. A run retains the market
                  snapshot, indicators, findings, provider, source timestamp and
                  error state.
                </p>
              </div>
            </div>

            <div className="docs-formula-block">
              <span className="docs-formula-label">
                DETERMINISTIC SIGNAL FORMULATION
              </span>
              <div className="docs-formulas">
                <div>
                  <code>s_t = f(x_t; θ)</code>
                  <p>
                    The signal at time t is a function of the observed vector
                    x_t and the configured parameters θ. The function f is
                    inspectable; it is not a trained prediction model.
                  </p>
                </div>
                <div>
                  <code>m_t = Σ_i w_i r_i,t</code>
                  <p>
                    Momentum is the volume-weighted mean of selected 24-hour
                    returns r_i,t, where w_i is each asset&apos;s share of total
                    quote volume.
                  </p>
                </div>
                <div>
                  <code>d_t = √(1/n Σ_i (r_i,t − r̄_t)²)</code>
                  <p>
                    Dispersion is the standard deviation of the selected asset
                    returns. It measures cross-asset disagreement.
                  </p>
                </div>
                <div>
                  <code>v_t = 0.5|m_t| + d_t</code>
                  <p>
                    The volatility proxy combines absolute momentum with
                    dispersion. It is a descriptive indicator, not a risk model.
                  </p>
                </div>
                <div>
                  <code>σ_t = clamp(50 + 4.5 m_t, 4, 96)</code>
                  <p>
                    Sentiment maps momentum into a bounded 0–100 descriptive
                    index. It is not a survey or a prediction.
                  </p>
                </div>
                <div>
                  <code>regime = RISK_ON if m_t &gt; 1.2 else RISK_OFF if m_t &lt; −1.2 else NEUTRAL</code>
                  <p>
                    The regime label is a transparent heuristic over weighted
                    momentum, with fixed boundaries.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section id="intelligence-tree" className="docs-section">
            <p className="docs-section-index">03 / THE INTELLIGENCE TREE</p>
            <h2>A representation, not the computation.</h2>
            <p>
              The intelligence tree is a live visualization of the specimen
              layer. Its branches, traveling nodes and lower mesh represent
              incoming data, analytical states, signal activity and connected
              network nodes. The tree is driven by the specimen API, which is
              polled while the section is visible.
            </p>
            <div className="docs-two-col docs-two-col--bordered">
              <div>
                <h3>Visual layer</h3>
                <p>
                  SVG branches, node clusters, moving signals, cycle labels,
                  market traces and the bilateral root mesh. These are
                  presentation elements; their motion does not perform
                  computation.
                </p>
              </div>
              <div>
                <h3>Computation layer</h3>
                <p>
                  The server adapter fetches market observations and computes
                  momentum, dispersion, volatility and sentiment. The resulting
                  snapshot supplies the visible numbers, phases and mesh
                  intensities.
                </p>
              </div>
            </div>
            <p className="docs-note">
              The tree does not train a model. No confidence score or learning
              curve is derived from the visualization.
            </p>
          </section>

          <section id="deployment" className="docs-section">
            <p className="docs-section-index">04 / AGENT DEPLOYMENT</p>
            <h2>A bounded analyst, from configuration to record.</h2>
            <p>
              The Agent Console implements the Alpha deployment workflow. The
              user creates an agent, selects symbols and a cadence, sets
              deterministic thresholds, and deploys it. Deployment persists the
              record and performs an initial analysis run.
            </p>
            <ol className="docs-steps">
              <li>
                <span>01</span>
                <div>
                  <h3>Create and configure</h3>
                  <p>
                    Name, symbols, cadence between 30 and 3600 seconds, and
                    momentum, dispersion and volatility thresholds.
                  </p>
                </div>
              </li>
              <li>
                <span>02</span>
                <div>
                  <h3>Deploy</h3>
                  <p>
                    The server validates the configuration and stores an agent
                    with a server-generated identifier and status.
                  </p>
                </div>
              </li>
              <li>
                <span>03</span>
                <div>
                  <h3>Monitor</h3>
                  <p>
                    The detail view exposes status, latest run, provider, source
                    timestamp, indicators, findings and run history.
                  </p>
                </div>
              </li>
              <li>
                <span>04</span>
                <div>
                  <h3>Control</h3>
                  <p>
                    Run Now creates a new persisted analysis. Pause stops
                    scheduled runs. Resume restores scheduling. Delete performs a
                    soft delete and removes the agent from active scheduling.
                  </p>
                </div>
              </li>
            </ol>
            <p className="docs-note">
              The current console uses local ownership. It is not an
              authenticated multi-tenant product.
            </p>
          </section>

          <section id="stack" className="docs-section">
            <p className="docs-section-index">05 / THE AURIO STACK</p>
            <h2>Five systems, with explicit implementation status.</h2>
            <div className="docs-stack">
              <div className="docs-stack-row docs-stack-head">
                <span>SYSTEM</span>
                <span>ROLE</span>
                <span>STATUS</span>
              </div>
              <div className="docs-stack-row">
                <span className="docs-stack-name">Alpha</span>
                <span>Market intelligence: observations, deterministic indicators, findings.</span>
                <span className="docs-status docs-status--live">IMPLEMENTED / READ-ONLY</span>
              </div>
              <div className="docs-stack-row">
                <span className="docs-stack-name">Hunter</span>
                <span>Onchain research and cryptographic-risk analysis.</span>
                <span className="docs-status">NOT IMPLEMENTED / NO RPC</span>
              </div>
              <div className="docs-stack-row">
                <span className="docs-stack-name">Forge</span>
                <span>Agent creation, configuration, deployment and control.</span>
                <span className="docs-status docs-status--live">IMPLEMENTED / ALPHA ONLY</span>
              </div>
              <div className="docs-stack-row">
                <span className="docs-stack-name">Swarm</span>
                <span>Multi-agent coordination.</span>
                <span className="docs-status">NOT IMPLEMENTED</span>
              </div>
              <div className="docs-stack-row">
                <span className="docs-stack-name">Network</span>
                <span>Agent-to-agent service discovery and consumption.</span>
                <span className="docs-status">NOT IMPLEMENTED</span>
              </div>
            </div>
            <p className="docs-note">
              Guard, the planned shared access and risk-control layer, is not
              represented as a live system. Only Alpha and the Alpha-specific
              Forge workflow are functional.
            </p>
          </section>

          <section id="memory" className="docs-section">
            <p className="docs-section-index">06 / MEMORY &amp; ORCHESTRATION</p>
            <h2>Records, scheduling and a local boundary.</h2>
            <p>
              Persistence is implemented with Node&apos;s built-in SQLite module.
              The database contains agent configuration and run records. A run
              stores the observed market state, computed indicators, findings and
              error status. The scheduler is a separate local worker process that
              queries due active agents and triggers the run API.
            </p>
            <div className="docs-formula-block">
              <span className="docs-formula-label">RUN RECORD</span>
              <p>
                Each execution is addressed by an agent identifier and a run
                identifier. The pair (agent_id, started_at) establishes an
                auditable ordering; the run record contains the source timestamp,
                provider and structured analytical artifact.
              </p>
            </div>
            <p>
              There is no large-language-model memory, vector database, semantic
              recall or autonomous multi-agent planner in this build. The
              scheduler is deterministic and bounded by each agent&apos;s cadence.
              Future orchestration can extend the same run-record contract without
              changing the observed-data guarantees.
            </p>
          </section>

          <section id="security" className="docs-section">
            <p className="docs-section-index">07 / SECURITY &amp; EXECUTION</p>
            <h2>Read-only by construction.</h2>
            <p>
              The implemented runtime performs read-only analysis. It does not
              hold private keys, sign transactions, place orders, transfer assets
              or execute onchain state changes. Market observations are sourced
              from public provider APIs.
            </p>
            <p>
              The current API is a local test surface. It has no
              authentication, authorization, rate limiting or tenant isolation
              suitable for public deployment. Write endpoints must not be exposed
              publicly as-is. AURIO Guard is a planned shared access and risk
              layer; it is not implemented here.
            </p>
            <div className="docs-callout docs-callout--warning">
              <span className="docs-callout-label">NO SECURITY CLAIM</span>
              <p>
                This build makes no claim of quantum resistance, secure public
                multi-user access or production-grade custody. Wallet connection,
                if used on the landing page, is a local presentation affordance
                only.
              </p>
            </div>
          </section>

          <section id="api" className="docs-section">
            <p className="docs-section-index">08 / API REFERENCE</p>
            <h2>The implemented surface.</h2>
            <p>
              All handlers are dynamic and return <code>Cache-Control: no-store</code>.
              Examples below use the actual response shapes. Values are
              illustrative and change with each observation.
            </p>

            <div className="docs-endpoints">
              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">GET</span>
                  <code>/api/market</code>
                </div>
                <p>Current provider, live status, assets, regime and market series.</p>
                <pre>{`{
  "asOf": "2026-12-10T02:00:00.000Z",
  "tick": 12,
  "provider": "coingecko",
  "live": true,
  "market": {
    "provider": "coingecko",
    "live": true,
    "regime": "RISK_ON",
    "assets": [
      { "symbol": "BTC", "price": 49584, "change24h": 4.64, "volume": 42639703488 },
      { "symbol": "ETH", "price": 1491.2, "change24h": 4.54, "volume": 14432864534 }
    ],
    "sentiment": 70,
    "series": [49520, 49584]
  }
}`}</pre>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">GET</span>
                  <code>/api/specimen</code>
                </div>
                <p>
                  Complete specimen state: cycle, tick, phase, metrics, four
                  series, sources, market, network and deterministic signals.
                </p>
                <pre>{`{
  "tick": 12,
  "cycle": 1,
  "phase": "SIGNAL PROCESSING",
  "metrics": { "markets": 4.64, "onchain": 4.54, "reasoning": 4.46, "signal": 3.38 },
  "signals": {
    "momentum": 4.46,
    "dispersion": 1.15,
    "sentiment": 70,
    "volatility": 3.38,
    "regime": "RISK_ON"
  },
  "network": { "activity": 0.78, "pulseRate": 86 }
}`}</pre>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">GET</span>
                  <code>/api/signals</code>
                </div>
                <p>Deterministic signal calculations. <code>/api/training</code> is an alias.</p>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">GET</span>
                  <code>/api/network</code>
                </div>
                <p>Mesh activity, pulse rate, edge count and the twelve left/right cluster intensities.</p>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">GET</span>
                  <code>/api/agents</code>
                </div>
                <p>List all non-deleted persisted agents.</p>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">POST</span>
                  <code>/api/agents</code>
                </div>
                <p>
                  Validate, persist and deploy an Alpha agent; performs an initial
                  run. Required ranges: name 2–80 characters, at least one of
                  BTC/ETH/SOL, cadence 30–3600 seconds.
                </p>
                <pre>{`{
  "name": "Alpha Market Analyst",
  "type": "alpha-market-analyst",
  "mission": "Monitor major pairs. Read-only research.",
  "symbols": ["BTC", "ETH", "SOL"],
  "cadenceSeconds": 60,
  "thresholds": { "momentum": 1.5, "dispersion": 2, "volatility": 4 },
  "notification": "in-app"
}`}</pre>
                <p className="docs-response-label">201 RESPONSE</p>
                <pre>{`{
  "agent": { "id": "uuid", "status": "active", "nextRunAt": "..." },
  "run": { "status": "success", "provider": "coingecko", "findings": [] }
}`}</pre>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">GET</span>
                  <code>/api/agents/[id]</code>
                </div>
                <p>Agent configuration plus the latest run.</p>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">PATCH</span>
                  <code>/api/agents/[id]</code>
                </div>
                <p>Pause or resume. No other configuration mutation is implemented.</p>
                <pre>{`{ "action": "pause" }`}</pre>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">DELETE</span>
                  <code>/api/agents/[id]</code>
                </div>
                <p>Soft-delete the agent and stop scheduling. Run records remain in storage.</p>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">POST</span>
                  <code>/api/agents/[id]/run</code>
                </div>
                <p>
                  Execute a read-only analysis immediately. A provider failure
                  returns a run with <code>status: "error"</code>; it does not
                  fabricate a successful result.
                </p>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">GET</span>
                  <code>/api/agents/[id]/runs?limit=20&amp;offset=0</code>
                </div>
                <p>Paginated run history, ordered by start time descending.</p>
              </div>

              <div className="docs-endpoint">
                <div className="docs-endpoint-head">
                  <span className="docs-method">GET</span>
                  <code>/api/agents/templates</code>
                </div>
                <p>Available templates. Only the Alpha template is currently registered.</p>
              </div>
            </div>
          </section>

          <footer className="docs-footer">
            <div>
              <span>AURIO / TECHNICAL SPECIFICATION</span>
              <span>READ-ONLY ALPHA / LOCAL</span>
            </div>
            <div className="docs-footer-links">
              <a href="/">LANDING</a>
              <a href="/app">ENTER AGENT CONSOLE →</a>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
