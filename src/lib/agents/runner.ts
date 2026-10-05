import { getMarketAnalysis, computeSignals } from "@/lib/specimen-engine";
import {
  finishRun,
  getAgent,
  getLatestSuccessfulRun,
  hasRunningRun,
  startRun,
  updateAgentAfterRun,
} from "./store";
import type {
  Agent,
  AgentRun,
  AgentSymbol,
  Finding,
  RunIndicators,
  RunMarketSnapshot,
} from "./types";

export class AgentError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "AgentError";
    this.status = status;
  }
}

function intervalReturns(
  previous: AgentRun | null,
  quotes: Array<{ symbol: string; price: number }>,
): Record<string, number> {
  if (!previous?.marketSnapshot) return {};
  const previousPrices = new Map(
    previous.marketSnapshot.assets.map((asset) => [asset.symbol, asset.price]),
  );
  const returns: Record<string, number> = {};
  for (const quote of quotes) {
    const before = previousPrices.get(quote.symbol);
    if (!before || before <= 0) continue;
    returns[quote.symbol] = Math.round((quote.price / before - 1) * 10000) / 100;
  }
  return returns;
}

function evaluateFindings(
  agent: Agent,
  quotes: Array<{ symbol: string; change24h: number; price: number; volume: number }>,
  signals: {
    momentum: number;
    dispersion: number;
    sentiment: number;
    volatility: number;
    regime: "RISK_ON" | "NEUTRAL" | "RISK_OFF";
  },
  sourceTimestamp: string,
  returns: Record<string, number>,
): Finding[] {
  const findings: Finding[] = [];
  const thresholds = agent.thresholds;

  for (const quote of quotes) {
    if (quote.change24h >= thresholds.momentum) {
      findings.push({
        id: `momentum-up-${quote.symbol}`,
        severity: "watch",
        title: `${quote.symbol} momentum above threshold`,
        detail: `${quote.symbol} is up ${quote.change24h.toFixed(2)}% over 24h, above the configured ${thresholds.momentum.toFixed(2)}% threshold.`,
        rule: "24h price change >= configured momentum threshold",
        evidence: {
          symbol: quote.symbol,
          change24h: quote.change24h,
          threshold: thresholds.momentum,
        },
      });
    } else if (quote.change24h <= -thresholds.momentum) {
      findings.push({
        id: `momentum-down-${quote.symbol}`,
        severity: "alert",
        title: `${quote.symbol} negative momentum`,
        detail: `${quote.symbol} is down ${quote.change24h.toFixed(2)}% over 24h, below the negative of the configured ${thresholds.momentum.toFixed(2)}% threshold.`,
        rule: "24h price change <= -configured momentum threshold",
        evidence: {
          symbol: quote.symbol,
          change24h: quote.change24h,
          threshold: thresholds.momentum,
        },
      });
    }
  }

  if (signals.regime === "RISK_OFF") {
    findings.push({
      id: "regime-risk-off",
      severity: "alert",
      title: "Risk-off regime detected",
      detail: `Selected-asset momentum is ${signals.momentum.toFixed(2)}%, below the risk-off heuristic boundary of -1.20%.`,
      rule: "Weighted momentum < -1.20% => RISK_OFF",
      evidence: { momentum: signals.momentum, boundary: -1.2 },
    });
  } else if (signals.regime === "RISK_ON") {
    findings.push({
      id: "regime-risk-on",
      severity: "info",
      title: "Risk-on regime detected",
      detail: `Selected-asset momentum is ${signals.momentum.toFixed(2)}%, above the risk-on heuristic boundary of 1.20%.`,
      rule: "Weighted momentum > 1.20% => RISK_ON",
      evidence: { momentum: signals.momentum, boundary: 1.2 },
    });
  }

  if (signals.dispersion >= thresholds.dispersion) {
    findings.push({
      id: "dispersion",
      severity: "watch",
      title: "Cross-asset dispersion above threshold",
      detail: `The spread of selected 24h changes is ${signals.dispersion.toFixed(2)} percentage points, at or above the configured ${thresholds.dispersion.toFixed(2)} threshold.`,
      rule: "Std. dev. of 24h changes >= configured dispersion threshold",
      evidence: {
        dispersion: signals.dispersion,
        threshold: thresholds.dispersion,
      },
    });
  }

  if (signals.volatility >= thresholds.volatility) {
    findings.push({
      id: "volatility",
      severity: "watch",
      title: "Derived volatility above threshold",
      detail: `The deterministic volatility proxy is ${signals.volatility.toFixed(2)}%, at or above the configured ${thresholds.volatility.toFixed(2)}%.`,
      rule: "0.5 * |momentum| + dispersion >= configured volatility threshold",
      evidence: {
        volatility: signals.volatility,
        threshold: thresholds.volatility,
      },
    });
  }

  const ageMs = sourceTimestamp
    ? Date.now() - new Date(sourceTimestamp).getTime()
    : Number.POSITIVE_INFINITY;
  if (!sourceTimestamp || ageMs > 90_000) {
    findings.push({
      id: "stale-market-data",
      severity: "alert",
      title: "Market observation is stale",
      detail: sourceTimestamp
        ? `The market observation is ${Math.round(ageMs / 1000)} seconds old, above the 90-second staleness limit.`
        : "The market observation has no source timestamp.",
      rule: "Source timestamp age <= 90 seconds",
      evidence: {
        sourceTimestamp,
        ageSeconds: Number.isFinite(ageMs) ? Math.round(ageMs / 1000) : -1,
      },
    });
  }

  for (const [symbol, value] of Object.entries(returns)) {
    if (Math.abs(value) >= 0.5) {
      findings.push({
        id: `interval-return-${symbol}`,
        severity: value > 0 ? "info" : "watch",
        title: `${symbol} interval return ${value >= 0 ? "+" : ""}${value.toFixed(2)}%`,
        detail: `Price changed ${value.toFixed(2)}% since the previous saved observation.`,
        rule: "Absolute interval return >= 0.50%",
        evidence: { symbol, intervalReturn: value, threshold: 0.5 },
      });
    }
  }

  if (findings.length === 0) {
    findings.push({
      id: "no-thresholds",
      severity: "info",
      title: "No configured thresholds crossed",
      detail:
        "The latest real observations did not cross any configured momentum, dispersion, volatility or staleness rule.",
      rule: "All configured thresholds false",
      evidence: {
        momentum: signals.momentum,
        dispersion: signals.dispersion,
        volatility: signals.volatility,
        regime: signals.regime,
      },
    });
  }

  return findings;
}

export async function executeAgentRun(
  agentId: string,
): Promise<{ agent: Agent; run: AgentRun }> {
  const agent = getAgent(agentId);
  if (!agent || agent.status === "deleted") {
    throw new AgentError(404, "Agent not found");
  }
  if (hasRunningRun(agentId)) {
    throw new AgentError(409, "An analysis run is already in progress");
  }

  const run = startRun(agentId);

  try {
    const market = await getMarketAnalysis();
    if (!market.live) {
      throw new Error(
        "Market provider unavailable. Run aborted instead of using fallback data.",
      );
    }
    const selectedQuotes = market.quotes.filter((quote) =>
      agent.symbols.includes(quote.symbol as AgentSymbol),
    );
    if (selectedQuotes.length === 0) {
      throw new Error("No configured symbols are available from the market provider");
    }

    const signals = computeSignals(selectedQuotes);
    const previous = getLatestSuccessfulRun(agentId);
    const returns = intervalReturns(previous, selectedQuotes);
    const indicators: RunIndicators = {
      momentum: signals.momentum,
      dispersion: signals.dispersion,
      sentiment: signals.sentiment,
      volatility: signals.volatility,
      regime: signals.regime,
      intervalReturns: returns,
    };
    const findings = evaluateFindings(
      agent,
      selectedQuotes,
      signals,
      market.fetchedAt,
      returns,
    );
    const marketSnapshot: RunMarketSnapshot = {
      provider: market.provider,
      live: market.live,
      fetchedAt: market.fetchedAt,
      assets: selectedQuotes.map((quote) => ({
        symbol: quote.symbol,
        name: quote.name,
        price: quote.price,
        change24h: quote.change24h,
        volume: quote.volume,
      })),
      signals,
    };

    const finishedAt = new Date();
    const nextRunAt =
      agent.status === "active"
        ? new Date(finishedAt.getTime() + agent.cadenceSeconds * 1000).toISOString()
        : null;
    const finished = finishRun(run.id, {
      status: "success",
      provider: market.provider,
      sourceTimestamp: market.fetchedAt,
      marketSnapshot,
      indicators,
      findings,
      error: null,
    });
    updateAgentAfterRun(agentId, {
      status: agent.status === "paused" ? "paused" : "active",
      lastRunAt: finished.finishedAt ?? finishedAt.toISOString(),
      nextRunAt,
      lastError: null,
    });
    const updated = getAgent(agentId);
    if (!updated) throw new Error("Agent disappeared after run");
    return { agent: updated, run: finished };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown analysis failure";
    const finished = finishRun(run.id, {
      status: "error",
      provider: "",
      sourceTimestamp: null,
      marketSnapshot: null,
      indicators: null,
      findings: [],
      error: message,
    });
    const nextAttempt = new Date(
      Date.now() + agent.cadenceSeconds * 1000,
    ).toISOString();
    updateAgentAfterRun(agentId, {
      status: "error",
      lastRunAt: finished.finishedAt ?? new Date().toISOString(),
      nextRunAt: nextAttempt,
      lastError: message,
    });
    const updated = getAgent(agentId);
    if (!updated) throw new Error("Agent disappeared after failed run");
    return { agent: updated, run: finished };
  }
}
