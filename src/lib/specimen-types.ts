export type SpecimenSource = {
  id: "markets" | "onchain" | "sentiment" | "macro";
  label: string;
  status: string;
  activity: number;
  active: boolean;
  color: string;
};

export type SpecimenMetrics = {
  markets: number;
  onchain: number;
  reasoning: number;
  signal: number;
};

export type SpecimenSeries = {
  markets: number[];
  onchain: number[];
  reasoning: number[];
  signal: number[];
};

export type AssetQuote = {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  volume: number;
  accent: string;
};

export type MarketRegime = "RISK_ON" | "NEUTRAL" | "RISK_OFF";

export type MarketSnapshot = {
  asOf: string;
  provider: string;
  live: boolean;
  fetchedAt: string;
  regime: MarketRegime;
  assets: AssetQuote[];
  totalVolume: number;
  sentiment: number;
  series: number[];
};

export type NetworkCluster = {
  id: string;
  side: "left" | "right";
  intensity: number;
  state: string;
};

export type NetworkSnapshot = {
  asOf: string;
  activity: number;
  pulseRate: number;
  edges: number;
  clusters: NetworkCluster[];
};

export type SignalStage = {
  id: "signalRefinement" | "patternMemory" | "selfCorrection";
  label: string;
  value: number;
  display: string;
  state: string;
  activity: number;
};

export type SignalSnapshot = {
  asOf: string;
  provider: string;
  live: boolean;
  regime: MarketRegime;
  stage: string;
  momentum: number;
  dispersion: number;
  sentiment: number;
  volatility: number;
  stages: SignalStage[];
};

export type SpecimenSnapshot = {
  asOf: string;
  source: "server-market-signals";
  engine: string;
  tickMs: number;
  cycle: number;
  tick: number;
  phase: string;
  phaseIndex: number;
  phaseProgress: number;
  metrics: SpecimenMetrics;
  series: SpecimenSeries;
  sources: SpecimenSource[];
  market: MarketSnapshot;
  network: NetworkSnapshot;
  signals: SignalSnapshot;
};
