"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  Agent,
  AgentDetailResponse,
  AgentRun,
  AgentRunsResponse,
} from "@/lib/agents/types";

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

export function AgentDetail({ id }: { id: string }) {
  const router = useRouter();
  const [detail, setDetail] = useState<AgentDetailResponse | null>(null);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [detailResponse, runsResponse] = await Promise.all([
        fetch(`/api/agents/${id}`, { cache: "no-store" }),
        fetch(`/api/agents/${id}/runs?limit=20`, { cache: "no-store" }),
      ]);
      const detailData = (await detailResponse.json()) as AgentDetailResponse & {
        error?: string;
      };
      const runsData = (await runsResponse.json()) as AgentRunsResponse & {
        error?: string;
      };
      if (!detailResponse.ok) {
        throw new Error(detailData.error ?? "Could not load agent");
      }
      setDetail(detailData);
      setRuns(runsData.runs ?? []);
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Could not load agent",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
    const interval = window.setInterval(load, 5000);
    return () => window.clearInterval(interval);
  }, [load]);

  const runNow = async () => {
    setBusy("run");
    setActionError(null);
    try {
      const response = await fetch(`/api/agents/${id}/run`, {
        method: "POST",
      });
      const data = (await response.json()) as {
        agent?: Agent;
        run?: AgentRun;
        error?: string;
      };
      if (!response.ok || !data.agent || !data.run) {
        throw new Error(data.error ?? "Run failed");
      }
      setDetail((current) =>
        current ? { ...current, agent: data.agent!, latestRun: data.run! } : current,
      );
      if (data.run.status === "error") {
        setActionError(data.run.error ?? "The analysis run failed");
      }
      await load();
    } catch (runError) {
      setActionError(
        runError instanceof Error ? runError.message : "Run failed",
      );
    } finally {
      setBusy(null);
    }
  };

  const toggleStatus = async () => {
    if (!detail) return;
    const action = detail.agent.status === "paused" ? "resume" : "pause";
    setBusy(action);
    setActionError(null);
    try {
      const response = await fetch(`/api/agents/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json()) as { agent?: Agent; error?: string };
      if (!response.ok || !data.agent) {
        throw new Error(data.error ?? "Could not update agent");
      }
      setDetail((current) =>
        current ? { ...current, agent: data.agent! } : current,
      );
    } catch (updateError) {
      setActionError(
        updateError instanceof Error
          ? updateError.message
          : "Could not update agent",
      );
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!detail) return;
    if (!window.confirm(`Delete "${detail.agent.name}"? This stops scheduling.`)) {
      return;
    }
    setBusy("delete");
    setActionError(null);
    try {
      const response = await fetch(`/api/agents/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not delete agent");
      router.push("/app");
    } catch (deleteError) {
      setActionError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete agent",
      );
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <main className="console">
        <div className="console-shell">
          <p className="console-muted">Loading agent…</p>
        </div>
      </main>
    );
  }

  if (error || !detail) {
    return (
      <main className="console">
        <div className="console-shell">
          <Link className="console-back" href="/app">
            ← BACK TO CONSOLE
          </Link>
          <div className="console-error" role="alert">
            {error ?? "Agent not found"}
          </div>
        </div>
      </main>
    );
  }

  const { agent, latestRun } = detail;
  const indicators = latestRun?.indicators;
  const market = latestRun?.marketSnapshot;

  return (
    <main className="console">
      <div className="console-shell">
        <header className="console-header">
          <div>
            <Link className="console-brand" href="/">
              AURIO
            </Link>
            <p className="console-kicker">AGENT DETAIL / {agent.id}</p>
          </div>
          <div className="console-header-right">
            <span className="console-demo-badge">
              DEMO MODE — READ-ONLY MARKET ANALYSIS
            </span>
            <Link className="console-back" href="/app">
              ← BACK TO CONSOLE
            </Link>
          </div>
        </header>

        <div className="console-runtime-strip">
          <span>
            <i aria-hidden="true" /> RUNTIME ONLINE
          </span>
          <span>STORE / SQLITE</span>
          <span>LAYER / ORCHESTRATED</span>
          <span>MODE / READ-ONLY</span>
        </div>

        <section className="console-hero console-hero--detail">
          <p className="console-eyebrow">ALPHA / MARKET ANALYST</p>
          <h1>{agent.name}</h1>
          <div className="console-detail-status">
            <span className={`console-status console-status--${agent.status}`}>
              {statusLabel(agent.status)}
            </span>
            <span className="console-muted">
              Every {agent.cadenceSeconds}s · {agent.symbols.join(" / ")}
            </span>
          </div>
          <p className="console-lede">{agent.mission || "No mission metadata."}</p>

          <div className="console-actions">
            <button
              className="console-primary"
              type="button"
              onClick={runNow}
              disabled={busy !== null}
            >
              {busy === "run" ? "RUNNING…" : "RUN NOW"}
            </button>
            <button
              className="console-secondary"
              type="button"
              onClick={toggleStatus}
              disabled={busy !== null}
            >
              {busy === "pause" || busy === "resume"
                ? "UPDATING…"
                : agent.status === "paused"
                  ? "RESUME"
                  : "PAUSE"}
            </button>
            <button
              className="console-danger"
              type="button"
              onClick={remove}
              disabled={busy !== null}
            >
              {busy === "delete" ? "DELETING…" : "DELETE"}
            </button>
          </div>

          {agent.lastError && (
            <div className="console-error" role="alert">
              Last error: {agent.lastError}
            </div>
          )}
          {actionError && (
            <div className="console-error" role="alert">
              {actionError}
            </div>
          )}
        </section>

        <div className="console-detail-grid">
          <section className="console-panel">
            <div className="console-panel-head">
              <h2>Configuration</h2>
            </div>
            <dl className="console-kv">
              <div>
                <dt>Template</dt>
                <dd>Alpha — Market Analyst v0.1</dd>
              </div>
              <div>
                <dt>Symbols</dt>
                <dd>{agent.symbols.join(" / ")}</dd>
              </div>
              <div>
                <dt>Cadence</dt>
                <dd>{agent.cadenceSeconds} seconds</dd>
              </div>
              <div>
                <dt>Momentum threshold</dt>
                <dd>{agent.thresholds.momentum}%</dd>
              </div>
              <div>
                <dt>Dispersion threshold</dt>
                <dd>{agent.thresholds.dispersion}</dd>
              </div>
              <div>
                <dt>Volatility threshold</dt>
                <dd>{agent.thresholds.volatility}%</dd>
              </div>
              <div>
                <dt>Notification</dt>
                <dd>{agent.notification}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDate(agent.createdAt)}</dd>
              </div>
              <div>
                <dt>Last run</dt>
                <dd>{formatDate(agent.lastRunAt)}</dd>
              </div>
              <div>
                <dt>Next scheduled run</dt>
                <dd>
                  {agent.status === "active" ? formatDate(agent.nextRunAt) : "—"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="console-panel">
            <div className="console-panel-head">
              <h2>Latest Run</h2>
              {latestRun && (
                <span className={`console-status console-status--${latestRun.status}`}>
                  {latestRun.status.toUpperCase()}
                </span>
              )}
            </div>

            {!latestRun && (
              <p className="console-muted">No analysis runs yet.</p>
            )}

            {latestRun && (
              <>
                <dl className="console-kv">
                  <div>
                    <dt>Started</dt>
                    <dd>{formatDate(latestRun.startedAt)}</dd>
                  </div>
                  <div>
                    <dt>Finished</dt>
                    <dd>{formatDate(latestRun.finishedAt)}</dd>
                  </div>
                  <div>
                    <dt>Provider</dt>
                    <dd>{latestRun.provider || "—"}</dd>
                  </div>
                  <div>
                    <dt>Source timestamp</dt>
                    <dd>{formatDate(latestRun.sourceTimestamp)}</dd>
                  </div>
                </dl>

                {latestRun.error && (
                  <div className="console-error" role="alert">
                    {latestRun.error}
                  </div>
                )}

                {indicators && (
                  <div className="console-indicators">
                    <div>
                      <span>Momentum</span>
                      <strong>{indicators.momentum.toFixed(2)}%</strong>
                    </div>
                    <div>
                      <span>Dispersion</span>
                      <strong>{indicators.dispersion.toFixed(2)}</strong>
                    </div>
                    <div>
                      <span>Sentiment</span>
                      <strong>{indicators.sentiment}/100</strong>
                    </div>
                    <div>
                      <span>Volatility</span>
                      <strong>{indicators.volatility.toFixed(2)}%</strong>
                    </div>
                    <div>
                      <span>Regime</span>
                      <strong>{indicators.regime}</strong>
                    </div>
                  </div>
                )}

                {market && (
                  <div className="console-market">
                    <h3>Market observations</h3>
                    {market.assets.map((asset) => (
                      <div className="console-market-row" key={asset.symbol}>
                        <span>{asset.symbol}</span>
                        <span>${asset.price.toLocaleString("en-US")}</span>
                        <span
                          className={
                            asset.change24h >= 0 ? "is-positive" : "is-negative"
                          }
                        >
                          {asset.change24h >= 0 ? "+" : ""}
                          {asset.change24h.toFixed(2)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {latestRun.findings.length > 0 && (
                  <div className="console-findings">
                    <h3>Findings</h3>
                    {latestRun.findings.map((finding) => (
                      <article
                        className={`console-finding console-finding--${finding.severity}`}
                        key={finding.id}
                      >
                        <div className="console-finding-head">
                          <span>{finding.severity.toUpperCase()}</span>
                          <strong>{finding.title}</strong>
                        </div>
                        <p>{finding.detail}</p>
                        <p className="console-rule">Rule: {finding.rule}</p>
                        <p className="console-evidence">
                          {Object.entries(finding.evidence)
                            .map(([key, value]) => `${key}: ${value}`)
                            .join(" · ")}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <section className="console-panel">
          <div className="console-panel-head">
            <h2>Run History</h2>
            <span className="console-count">{runs.length}</span>
          </div>
          {runs.length === 0 && (
            <p className="console-muted">No runs recorded yet.</p>
          )}
          <div className="console-run-list">
            {runs.map((run) => (
              <div className="console-run" key={run.id}>
                <span className={`console-status console-status--${run.status}`}>
                  {run.status.toUpperCase()}
                </span>
                <span>{formatDate(run.startedAt)}</span>
                <span>{run.provider || "—"}</span>
                <span>
                  {run.findings.length} finding
                  {run.findings.length === 1 ? "" : "s"}
                </span>
                <span className="console-run-id">{run.id.slice(0, 8)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
