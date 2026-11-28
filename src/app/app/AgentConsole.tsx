"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ALPHA_TEMPLATE } from "@/lib/agents/templates";
import type { Agent, AgentSymbol, AgentThresholds } from "@/lib/agents/types";

const SYMBOLS: AgentSymbol[] = ["BTC", "ETH", "SOL"];
const CADENCES = [30, 60, 120, 300];

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function statusLabel(status: Agent["status"]) {
  return status.toUpperCase();
}

function ConsoleMotif() {
  return (
    <svg className="console-motif" viewBox="0 0 280 170" aria-hidden="true">
      <g className="console-motif-links" fill="none" stroke="currentColor">
        <path d="M8 132C54 118 68 88 108 92S176 56 216 64 256 36 274 24" />
        <path d="M20 44C58 62 86 54 112 72S170 120 214 112 250 128 274 118" />
        <path d="M108 92C130 76 148 82 162 68S196 26 216 64" />
      </g>
      <g fill="currentColor">
        <circle cx="8" cy="132" r="2.6" />
        <circle cx="108" cy="92" r="3.4" />
        <circle cx="216" cy="64" r="2.6" />
        <circle cx="274" cy="24" r="1.8" />
        <circle cx="20" cy="44" r="2" />
        <circle cx="112" cy="72" r="2.4" />
        <circle cx="214" cy="112" r="2.2" />
        <circle cx="274" cy="118" r="1.6" />
      </g>
    </svg>
  );
}

function ConsoleRuntimeStrip() {
  return (
    <div className="console-runtime-strip">
      <span>
        <i aria-hidden="true" /> RUNTIME ONLINE
      </span>
      <span>STORE / SQLITE</span>
      <span>LAYER / ORCHESTRATED</span>
      <span>MODE / READ-ONLY</span>
    </div>
  );
}

export function AgentConsole() {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deploying, setDeploying] = useState(false);
  const [deployError, setDeployError] = useState<string | null>(null);
  const [name, setName] = useState("Alpha Market Analyst");
  const [mission, setMission] = useState(
    "Monitor major crypto pairs and report deterministic threshold crossings. Read-only research.",
  );
  const [symbols, setSymbols] = useState<AgentSymbol[]>(["BTC", "ETH", "SOL"]);
  const [cadenceSeconds, setCadenceSeconds] = useState(
    ALPHA_TEMPLATE.defaultCadenceSeconds,
  );
  const [thresholds, setThresholds] = useState<AgentThresholds>({
    ...ALPHA_TEMPLATE.defaultThresholds,
  });

  const loadAgents = useCallback(async () => {
    try {
      const response = await fetch("/api/agents", { cache: "no-store" });
      const data = (await response.json()) as {
        agents?: Agent[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Could not load agents");
      setAgents(data.agents ?? []);
      setLoadError(null);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load agents",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgents();
    const interval = window.setInterval(loadAgents, 5000);
    return () => window.clearInterval(interval);
  }, [loadAgents]);

  const toggleSymbol = (symbol: AgentSymbol) => {
    setSymbols((current) => {
      if (current.includes(symbol)) {
        return current.length === 1
          ? current
          : current.filter((item) => item !== symbol);
      }
      return [...current, symbol];
    });
  };

  const deploy = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDeploying(true);
    setDeployError(null);
    try {
      const response = await fetch("/api/agents", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          mission,
          symbols,
          cadenceSeconds,
          thresholds,
          notification: "in-app",
          type: "alpha-market-analyst",
        }),
      });
      const data = (await response.json()) as {
        agent?: Agent;
        error?: string;
      };
      if (!response.ok || !data.agent) {
        throw new Error(data.error ?? "Deployment failed");
      }
      await loadAgents();
      router.push(`/app/agents/${data.agent.id}`);
    } catch (error) {
      setDeployError(
        error instanceof Error ? error.message : "Deployment failed",
      );
    } finally {
      setDeploying(false);
    }
  };

  return (
    <main className="console">
      <div className="console-shell">
        <header className="console-header">
          <div>
            <Link className="console-brand" href="/">
              AURIO
            </Link>
            <p className="console-kicker">AGENT CONSOLE / ALPHA</p>
          </div>
          <div className="console-header-right">
            <span className="console-mode-badge">
              READ-ONLY MARKET ANALYSIS
            </span>
            <Link className="console-back" href="/">
              ← BACK TO AURIO
            </Link>
          </div>
        </header>

        <ConsoleRuntimeStrip />

        <section className="console-hero">
          <ConsoleMotif />
          <p className="console-eyebrow">FUNCTIONAL MVP / PERSISTENT AGENTS</p>
          <h1>Deploy your first market analyst.</h1>
          <p className="console-lede">
            Configure a bounded read-only agent. It fetches real BTC/ETH/SOL
            observations, applies transparent threshold rules, stores every run,
            and can run on a schedule or on demand.
          </p>
        </section>

        <div className="console-grid">
          <section className="console-panel">
            <div className="console-panel-head">
              <h2>My Agents</h2>
              <span className="console-count">{agents.length}</span>
            </div>

            {loading && <p className="console-muted">Loading agents…</p>}
            {loadError && (
              <div className="console-error" role="alert">
                {loadError}
              </div>
            )}

            {!loading && !loadError && agents.length === 0 && (
              <div className="console-empty">
                <p>No agents deployed yet.</p>
                <p className="console-muted">
                  Deploy your first market analyst using the form.
                </p>
              </div>
            )}

            <div className="console-agent-list">
              {agents.map((agent) => (
                <Link
                  className="console-agent-card"
                  href={`/app/agents/${agent.id}`}
                  key={agent.id}
                >
                  <div className="console-agent-top">
                    <span className="console-agent-name">{agent.name}</span>
                    <span
                      className={`console-status console-status--${agent.status}`}
                    >
                      {statusLabel(agent.status)}
                    </span>
                  </div>
                  <p className="console-agent-meta">
                    {agent.symbols.join(" / ")} · every {agent.cadenceSeconds}s
                  </p>
                  <p className="console-agent-meta">
                    Last run {formatDate(agent.lastRunAt)}
                  </p>
                  {agent.lastError && (
                    <p className="console-agent-error">{agent.lastError}</p>
                  )}
                  <span className="console-agent-open">OPEN AGENT →</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="console-panel console-panel--form">
            <div className="console-panel-head">
              <h2>Create Agent</h2>
              <span className="console-count">01</span>
            </div>

            <div className="console-template">
              <span className="console-template-mode">READ-ONLY</span>
              <strong>{ALPHA_TEMPLATE.name}</strong>
              <p>{ALPHA_TEMPLATE.description}</p>
            </div>

            <form className="console-form" onSubmit={deploy}>
              <label>
                <span>Agent name</span>
                <input
                  value={name}
                  maxLength={80}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </label>

              <fieldset>
                <legend>Symbols</legend>
                <div className="console-symbols">
                  {SYMBOLS.map((symbol) => (
                    <button
                      type="button"
                      key={symbol}
                      className={symbols.includes(symbol) ? "is-on" : ""}
                      onClick={() => toggleSymbol(symbol)}
                      aria-pressed={symbols.includes(symbol)}
                    >
                      {symbol}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label>
                <span>Refresh cadence</span>
                <select
                  value={cadenceSeconds}
                  onChange={(event) =>
                    setCadenceSeconds(Number(event.target.value))
                  }
                >
                  {CADENCES.map((seconds) => (
                    <option value={seconds} key={seconds}>
                      Every {seconds} seconds
                    </option>
                  ))}
                </select>
              </label>

              <div className="console-thresholds">
                <label>
                  <span>Momentum %</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.1}
                    value={thresholds.momentum}
                    onChange={(event) =>
                      setThresholds((current) => ({
                        ...current,
                        momentum: Number(event.target.value),
                      }))
                    }
                  />
                </label>
                <label>
                  <span>Dispersion</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.1}
                    value={thresholds.dispersion}
                    onChange={(event) =>
                      setThresholds((current) => ({
                        ...current,
                        dispersion: Number(event.target.value),
                      }))
                    }
                  />
                </label>
                <label>
                  <span>Volatility %</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.1}
                    value={thresholds.volatility}
                    onChange={(event) =>
                      setThresholds((current) => ({
                        ...current,
                        volatility: Number(event.target.value),
                      }))
                    }
                  />
                </label>
              </div>

              <label>
                <span>Mission (descriptive metadata)</span>
                <textarea
                  value={mission}
                  maxLength={600}
                  rows={3}
                  onChange={(event) => setMission(event.target.value)}
                />
              </label>

              <p className="console-notice">
                Notification mode: in-app only. No trading, signing, transfers or
                model training.
              </p>

              {deployError && (
                <div className="console-error" role="alert">
                  {deployError}
                </div>
              )}

              <button className="console-primary" type="submit" disabled={deploying}>
                {deploying ? "DEPLOYING + INITIAL RUN…" : "DEPLOY AGENT"}
              </button>
            </form>
          </section>
        </div>

        <section className="console-panel console-roadmap">
          <div className="console-panel-head">
            <h2>Agent Roadmap</h2>
            <span className="console-count">06 SYSTEMS</span>
          </div>
          <div className="console-roadmap-grid">
            <div className="is-live">
              <strong>Alpha</strong>
              <span>LIVE — read-only market analyst</span>
            </div>
            <div>
              <strong>Hunter</strong>
              <span>NOT WIRED — onchain/RPC research</span>
            </div>
            <div className="is-live">
              <strong>Forge</strong>
              <span>THIS CONSOLE — deploy/run/manage</span>
            </div>
            <div>
              <strong>Swarm</strong>
              <span>FUTURE — no fake collaboration</span>
            </div>
            <div>
              <strong>Network</strong>
              <span>FUTURE — no fake agent economy</span>
            </div>
            <div>
              <strong>Guard</strong>
              <span>FUTURE — local permissions only</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
