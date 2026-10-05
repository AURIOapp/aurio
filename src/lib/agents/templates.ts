import type { AgentTemplate } from "./types";

export const ALPHA_TEMPLATE: AgentTemplate = {
  id: "alpha-market-analyst",
  name: "Alpha — Market Analyst",
  description:
    "Reads real BTC/ETH/SOL market observations and produces deterministic threshold-based findings. Read-only.",
  defaultSymbols: ["BTC", "ETH", "SOL"],
  defaultCadenceSeconds: 60,
  defaultThresholds: {
    momentum: 1.5,
    dispersion: 2,
    volatility: 4,
  },
  mode: "read-only",
};

export const AGENT_TEMPLATES: AgentTemplate[] = [ALPHA_TEMPLATE];
