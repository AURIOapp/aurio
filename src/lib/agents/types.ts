export type AgentStatus = "active" | "paused" | "error" | "deleted";

export type AgentTemplateId = "alpha-market-analyst";

export type AgentSymbol = "BTC" | "ETH" | "SOL";

export type AgentThresholds = {
  momentum: number;
  dispersion: number;
  volatility: number;
};

export type AgentConfig = {
  symbols: AgentSymbol[];
  cadenceSeconds: number;
  thresholds: AgentThresholds;
  notification: "in-app";
};

export type Agent = {
  id: string;
  name: string;
  type: AgentTemplateId;
  mission: string;
  symbols: AgentSymbol[];
  cadenceSeconds: number;
  thresholds: AgentThresholds;
  notification: "in-app";
  status: AgentStatus;
  createdAt: string;
  updatedAt: string;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastError: string | null;
};

export type RunIndicators = {
  momentum: number;
  dispersion: number;
  sentiment: number;
  volatility: number;
  regime: "RISK_ON" | "NEUTRAL" | "RISK_OFF";
  intervalReturns: Record<string, number>;
};

export type Finding = {
  id: string;
  severity: "info" | "watch" | "alert";
  title: string;
  detail: string;
  rule: string;
  evidence: Record<string, string | number>;
};

export type RunMarketSnapshot = {
  provider: string;
  live: boolean;
  fetchedAt: string;
  assets: Array<{
    symbol: string;
    name: string;
    price: number;
    change24h: number;
    volume: number;
  }>;
  signals: {
    momentum: number;
    dispersion: number;
    sentiment: number;
    volatility: number;
    regime: "RISK_ON" | "NEUTRAL" | "RISK_OFF";
  };
};

export type AgentRun = {
  id: string;
  agentId: string;
  startedAt: string;
  finishedAt: string | null;
  status: "running" | "success" | "error";
  provider: string;
  sourceTimestamp: string | null;
  marketSnapshot: RunMarketSnapshot | null;
  indicators: RunIndicators | null;
  findings: Finding[];
  error: string | null;
};

export type AgentTemplate = {
  id: AgentTemplateId;
  name: string;
  description: string;
  defaultSymbols: AgentSymbol[];
  defaultCadenceSeconds: number;
  defaultThresholds: AgentThresholds;
  mode: "read-only";
};

export type AgentListResponse = { agents: Agent[] };
export type AgentDetailResponse = {
  agent: Agent;
  latestRun: AgentRun | null;
};
export type AgentRunResponse = {
  agent: Agent;
  run: AgentRun;
};
export type AgentRunsResponse = { runs: AgentRun[] };
