import type {
  AssetQuote,
  MarketRegime,
  MarketSnapshot,
  NetworkCluster,
  NetworkSnapshot,
  SignalSnapshot,
  SpecimenMetrics,
  SpecimenSeries,
  SpecimenSnapshot,
  SpecimenSource,
} from "./specimen-types";

const TICK_MS = 2000;
const SERIES_LENGTH = 34;
const PHASE_TICKS = 3;
const MARKET_TTL_MS = 12_000;

const PHASES = [
  "DATA INGESTION",
  "SIGNAL PROCESSING",
  "PATTERN ANALYSIS",
  "MEMORY UPDATE",
  "FEEDBACK",
  "NEXT CYCLE",
] as const;

const SOURCE_META: Array<{
  id: SpecimenSource["id"];
  label: string;
  color: string;
}> = [
  { id: "markets", label: "MARKETS", color: "#78f7ff" },
  { id: "onchain", label: "ONCHAIN", color: "#b58cff" },
  { id: "sentiment", label: "SENTIMENT", color: "#ff6fe5" },
  { id: "macro", label: "MACRO SIGNALS", color: "#7dffb0" },
];

const ASSET_META: Record<
  string,
  { symbol: string; name: string; accent: string }
> = {
  bitcoin: { symbol: "BTC", name: "Bitcoin", accent: "#f5b94b" },
  ethereum: { symbol: "ETH", name: "Ethereum", accent: "#9ba6ff" },
  solana: { symbol: "SOL", name: "Solana", accent: "#7dffb0" },
  BTCUSDT: { symbol: "BTC", name: "Bitcoin", accent: "#f5b94b" },
  ETHUSDT: { symbol: "ETH", name: "Ethereum", accent: "#9ba6ff" },
  SOLUSDT: { symbol: "SOL", name: "Solana", accent: "#7dffb0" },
};

const FALLBACK_ASSETS: AssetQuote[] = [
  {
    symbol: "BTC",
    name: "Bitcoin",
    price: 49733,
    change24h: 5.03,
    volume: 42_739_268_867,
    accent: "#f5b94b",
  },
  {
    symbol: "ETH",
    name: "Ethereum",
    price: 1495.83,
    change24h: 4.82,
    volume: 14_475_164_303,
    accent: "#9ba6ff",
  },
  {
    symbol: "SOL",
    name: "Solana",
    price: 61.35,
    change24h: 2.59,
    volume: 3_614_624_416,
    accent: "#7dffb0",
  },
];

const CLUSTER_BASE = [0.62, 0.5, 0.7, 0.55, 0.6, 0.48, 0.64, 0.52, 0.68, 0.5, 0.6, 0.46];

type SignalCore = {
  momentum: number;
  dispersion: number;
  sentiment: number;
  volatility: number;
  regime: MarketRegime;
};

export type MarketAnalysis = {
  quotes: AssetQuote[];
  provider: string;
  live: boolean;
  fetchedAt: string;
  signals: SignalCore;
};

type MarketCache = {
  quotes: AssetQuote[];
  provider: string;
  live: boolean;
  fetchedAt: number;
  fetching: boolean;
};

type EngineHolder = {
  tick: number;
  phaseIndex: number;
  cycle: number;
  startedAt: number;
  lastAdvance: number;
  market: MarketCache;
  histories: {
    btc: number[];
    eth: number[];
    momentum: number[];
    volatility: number[];
  };
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function computeSignals(quotes: AssetQuote[]): SignalCore {
  const changes = quotes.map((quote) => quote.change24h);
  const volumes = quotes.map((quote) => quote.volume);
  const totalVolume = volumes.reduce((sum, volume) => sum + volume, 0) || 1;
  const momentum =
    changes.reduce((sum, change, index) => sum + change * volumes[index], 0) /
    totalVolume;
  const mean = changes.reduce((sum, change) => sum + change, 0) / changes.length;
  const dispersion = Math.sqrt(
    changes.reduce((sum, change) => sum + (change - mean) ** 2, 0) /
      changes.length,
  );
  const volatility = clamp(Math.abs(momentum) * 0.5 + dispersion, 0.2, 20);
  const sentiment = Math.round(clamp(50 + momentum * 4.5, 4, 96));
  const regime: MarketRegime =
    momentum > 1.2 ? "RISK_ON" : momentum < -1.2 ? "RISK_OFF" : "NEUTRAL";
  return {
    momentum: round(momentum),
    dispersion: round(dispersion),
    sentiment,
    volatility: round(volatility),
    regime,
  };
}

async function fetchCoinGecko(): Promise<{ quotes: AssetQuote[]; provider: string } | null> {
  const url =
    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true";
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as Record<
      string,
      { usd: number; usd_24h_change: number; usd_24h_vol: number }
    >;
    const quotes = ["bitcoin", "ethereum", "solana"]
      .filter((id) => data[id])
      .map((id) => {
        const meta = ASSET_META[id];
        return {
          symbol: meta.symbol,
          name: meta.name,
          price: round(data[id].usd, data[id].usd > 1000 ? 1 : 2),
          change24h: round(data[id].usd_24h_change),
          volume: Math.round(data[id].usd_24h_vol),
          accent: meta.accent,
        };
      });
    return quotes.length ? { quotes, provider: "coingecko" } : null;
  } catch {
    return null;
  }
}

async function fetchBinance(): Promise<{ quotes: AssetQuote[]; provider: string } | null> {
  const url =
    "https://api.binance.com/api/v3/ticker/24hr?symbols=%5B%22BTCUSDT%22,%22ETHUSDT%22,%22SOLUSDT%22%5D";
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as Array<{
      symbol: string;
      lastPrice: string;
      priceChangePercent: string;
      quoteVolume: string;
    }>;
    const quotes = data
      .filter((ticker) => ASSET_META[ticker.symbol])
      .map((ticker) => {
        const meta = ASSET_META[ticker.symbol];
        const price = Number(ticker.lastPrice);
        return {
          symbol: meta.symbol,
          name: meta.name,
          price: round(price, price > 1000 ? 1 : 2),
          change24h: round(Number(ticker.priceChangePercent)),
          volume: Math.round(Number(ticker.quoteVolume)),
          accent: meta.accent,
        };
      });
    return quotes.length ? { quotes, provider: "binance" } : null;
  } catch {
    return null;
  }
}

function pushHistory(history: number[], value: number): number[] {
  if (history.length === 0) {
    return Array.from({ length: SERIES_LENGTH }, () => value);
  }
  const next = [...history.slice(1), value];
  return next.length >= SERIES_LENGTH ? next.slice(-SERIES_LENGTH) : next;
}

function clusterState(intensity: number) {
  if (intensity > 0.8) return "REINFORCING";
  if (intensity > 0.64) return "ROUTING";
  if (intensity > 0.44) return "SYNCING";
  return "IDLE";
}

function buildSources(phaseIndex: number, activity: number): SpecimenSource[] {
  const active = phaseIndex < 4 ? phaseIndex : -1;
  const statuses: Record<SpecimenSource["id"], [string, string]> = {
    markets: ["STREAMING", "BUFFERED"],
    onchain: ["INDEXING", "QUEUED"],
    sentiment: ["SCORING", "SCANNING"],
    macro: ["SYNCING", "HOLDING"],
  };
  return SOURCE_META.map((source, index) => {
    const isActive = index === active;
    return {
      ...source,
      status: isActive ? statuses[source.id][0] : statuses[source.id][1],
      active: isActive,
      activity: round(isActive ? 0.7 + activity * 0.25 : 0.32 + activity * 0.22),
    };
  });
}

function buildClusters(signals: SignalCore, tick: number): NetworkCluster[] {
  return CLUSTER_BASE.map((base, index) => {
    const intensity = round(
      clamp(
        base +
          signals.momentum * 0.03 +
          signals.dispersion * 0.05 +
          Math.sin(tick * 0.35 + index * 0.9) * 0.03,
        0.18,
        0.98,
      ),
    );
    return {
      id: `${index < 6 ? "L" : "R"}${(index % 6) + 1}`,
      side: index < 6 ? "left" : "right",
      intensity,
      state: clusterState(intensity),
    };
  });
}

const globalForSpecimen = globalThis as typeof globalThis & {
  __AURIO_SPECIMEN_ENGINE__?: EngineHolder;
};

function getHolder(): EngineHolder {
  if (!globalForSpecimen.__AURIO_SPECIMEN_ENGINE__) {
    const now = Date.now();
    globalForSpecimen.__AURIO_SPECIMEN_ENGINE__ = {
      tick: 0,
      phaseIndex: 0,
      cycle: 1,
      startedAt: now,
      lastAdvance: now,
      market: {
        quotes: [],
        provider: "synthetic-fallback",
        live: false,
        fetchedAt: 0,
        fetching: false,
      },
      histories: {
        btc: [],
        eth: [],
        momentum: [],
        volatility: [],
      },
    };
  }
  return globalForSpecimen.__AURIO_SPECIMEN_ENGINE__;
}

function advanceToNow(holder: EngineHolder) {
  const now = Date.now();
  let steps = 0;
  while (now - holder.lastAdvance >= TICK_MS && steps < 300) {
    holder.tick += 1;
    const nextPhase = Math.floor(holder.tick / PHASE_TICKS) % PHASES.length;
    if (nextPhase === 0 && holder.phaseIndex !== 0) holder.cycle += 1;
    holder.phaseIndex = nextPhase;
    holder.lastAdvance += TICK_MS;
    steps += 1;
  }
  if (steps >= 300) holder.lastAdvance = now;
}

async function refreshMarket(holder: EngineHolder) {
  const now = Date.now();
  if (holder.market.fetchedAt && now - holder.market.fetchedAt < MARKET_TTL_MS) {
    return;
  }
  if (holder.market.fetching) return;
  holder.market.fetching = true;
  try {
    const result = (await fetchCoinGecko()) ?? (await fetchBinance());
    if (result) {
      holder.market.quotes = result.quotes;
      holder.market.provider = result.provider;
      holder.market.live = true;
      holder.market.fetchedAt = now;
    } else {
      holder.market.live = false;
      if (holder.market.quotes.length === 0) {
        holder.market.quotes = FALLBACK_ASSETS.map((asset) => ({ ...asset }));
        holder.market.provider = "synthetic-fallback";
      }
    }
  } finally {
    holder.market.fetching = false;
  }
}

function getQuotes(holder: EngineHolder): AssetQuote[] {
  return holder.market.quotes.length
    ? holder.market.quotes
    : FALLBACK_ASSETS.map((asset) => ({ ...asset }));
}

function buildSnapshot(holder: EngineHolder): SpecimenSnapshot {
  const asOf = new Date().toISOString();
  const quotes = getQuotes(holder);
  const signals = computeSignals(quotes);
  const phaseIndex = holder.phaseIndex;
  const phaseProgress = ((holder.tick % PHASE_TICKS) + 1) / PHASE_TICKS;

  const btc = quotes.find((quote) => quote.symbol === "BTC");
  const eth = quotes.find((quote) => quote.symbol === "ETH");
  const btcPrice = btc?.price ?? quotes[0]?.price ?? 0;
  const ethPrice = eth?.price ?? quotes[1]?.price ?? 0;

  holder.histories.btc = pushHistory(holder.histories.btc, btcPrice);
  holder.histories.eth = pushHistory(holder.histories.eth, ethPrice);
  holder.histories.momentum = pushHistory(holder.histories.momentum, signals.momentum);
  holder.histories.volatility = pushHistory(
    holder.histories.volatility,
    signals.volatility,
  );

  const clusters = buildClusters(signals, holder.tick);
  const activity = round(
    clamp(
      0.4 +
        Math.abs(signals.momentum) * 0.05 +
        signals.dispersion * 0.06 +
        (signals.sentiment - 50) / 220 +
        Math.sin(holder.tick * 0.3) * 0.02,
      0.2,
      0.98,
    ),
  );
  const pulseRate = Math.round(36 + activity * 64);

  const metrics: SpecimenMetrics = {
    markets: btc?.change24h ?? quotes[0]?.change24h ?? 0,
    onchain: eth?.change24h ?? quotes[1]?.change24h ?? 0,
    reasoning: signals.momentum,
    signal: signals.volatility,
  };

  const series: SpecimenSeries = {
    markets: [...holder.histories.btc],
    onchain: [...holder.histories.eth],
    reasoning: [...holder.histories.momentum],
    signal: [...holder.histories.volatility],
  };

  const sources = buildSources(phaseIndex, activity);

  const stages: SignalSnapshot["stages"] = [
    {
      id: "signalRefinement",
      label: "SIGNAL REFINEMENT",
      value: signals.momentum,
      display: `${signals.momentum >= 0 ? "+" : ""}${signals.momentum.toFixed(2)}%`,
      state: phaseIndex <= 1 ? "ACTIVE" : "MONITORING",
      activity: round(clamp(0.5 + Math.abs(signals.momentum) * 0.08, 0.2, 0.98)),
    },
    {
      id: "patternMemory",
      label: "PATTERN MEMORY",
      value: signals.dispersion,
      display: `${signals.dispersion.toFixed(1)}σ`,
      state: phaseIndex === 2 || phaseIndex === 3 ? "COMPARING" : "CACHED",
      activity: round(clamp(0.4 + signals.dispersion * 0.14, 0.2, 0.98)),
    },
    {
      id: "selfCorrection",
      label: "SELF-CORRECTION",
      value: signals.sentiment,
      display: `${signals.sentiment}/100`,
      state: phaseIndex === 4 ? "ADJUSTING" : "STANDBY",
      activity: round(signals.sentiment / 100),
    },
  ];

  const market: MarketSnapshot = {
    asOf,
    provider: holder.market.provider,
    live: holder.market.live,
    fetchedAt: holder.market.fetchedAt
      ? new Date(holder.market.fetchedAt).toISOString()
      : "",
    regime: signals.regime,
    assets: quotes.map((quote) => ({ ...quote })),
    totalVolume: quotes.reduce((sum, quote) => sum + quote.volume, 0),
    sentiment: signals.sentiment,
    series: [...holder.histories.btc],
  };

  const network: NetworkSnapshot = {
    asOf,
    activity,
    pulseRate,
    edges: 186,
    clusters,
  };

  const signalSnapshot: SignalSnapshot = {
    asOf,
    provider: holder.market.provider,
    live: holder.market.live,
    regime: signals.regime,
    stage: PHASES[phaseIndex],
    momentum: signals.momentum,
    dispersion: signals.dispersion,
    sentiment: signals.sentiment,
    volatility: signals.volatility,
    stages,
  };

  return {
    asOf,
    source: "server-market-signals",
    engine: "aurio-specimen-engine",
    tickMs: TICK_MS,
    cycle: holder.cycle,
    tick: holder.tick,
    phase: PHASES[phaseIndex],
    phaseIndex,
    phaseProgress: round(phaseProgress, 3),
    metrics,
    series,
    sources,
    market,
    network,
    signals: signalSnapshot,
  };
}

export async function getSpecimenSnapshot(): Promise<SpecimenSnapshot> {
  const holder = getHolder();
  advanceToNow(holder);
  await refreshMarket(holder);
  return buildSnapshot(holder);
}

export async function getMarketAnalysis(): Promise<MarketAnalysis> {
  const holder = getHolder();
  advanceToNow(holder);
  await refreshMarket(holder);
  const quotes = getQuotes(holder).map((quote) => ({ ...quote }));
  const signals = computeSignals(quotes);
  return {
    quotes,
    provider: holder.market.provider,
    live: holder.market.live,
    fetchedAt: holder.market.fetchedAt
      ? new Date(holder.market.fetchedAt).toISOString()
      : "",
    signals,
  };
}

export async function getMarketSnapshot(): Promise<{
  asOf: string;
  tick: number;
  provider: string;
  live: boolean;
  market: MarketSnapshot;
}> {
  const snapshot = await getSpecimenSnapshot();
  return {
    asOf: snapshot.asOf,
    tick: snapshot.tick,
    provider: snapshot.market.provider,
    live: snapshot.market.live,
    market: snapshot.market,
  };
}

export async function getNetworkSnapshot(): Promise<{
  asOf: string;
  tick: number;
  network: NetworkSnapshot;
}> {
  const snapshot = await getSpecimenSnapshot();
  return { asOf: snapshot.asOf, tick: snapshot.tick, network: snapshot.network };
}

export async function getSignalsSnapshot(): Promise<{
  asOf: string;
  tick: number;
  provider: string;
  live: boolean;
  signals: SignalSnapshot;
}> {
  const snapshot = await getSpecimenSnapshot();
  return {
    asOf: snapshot.asOf,
    tick: snapshot.tick,
    provider: snapshot.signals.provider,
    live: snapshot.signals.live,
    signals: snapshot.signals,
  };
}
