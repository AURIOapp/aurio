"use client";

import { useEffect, useMemo, useRef, useState, memo } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { SIM_TREE, TREE_VIEWBOX } from "./tree";
import { ROOT_MESH, ROOT_VIEWBOX } from "./rootNetwork";
import type {
  AssetQuote,
  MarketSnapshot,
  NetworkSnapshot,
  SpecimenSnapshot,
  SpecimenSource,
} from "@/lib/specimen-types";

const BUFFER = 34;
const SEED = 0xa0f10;
const LINK_INTERVAL = 2000;
const PHASES = [
  "DATA INGESTION",
  "SIGNAL PROCESSING",
  "PATTERN ANALYSIS",
  "MEMORY UPDATE",
  "FEEDBACK",
  "NEXT CYCLE",
] as const;
const PHASE_SHORT = ["INGEST", "PROCESS", "PATTERN", "MEMORY", "FEEDBACK", "RESET"];

const FALLBACK_SOURCES: SpecimenSource[] = [
  {
    id: "markets",
    label: "MARKETS",
    status: "LINKING",
    activity: 0.5,
    active: true,
    color: "#78f7ff",
  },
  {
    id: "onchain",
    label: "ONCHAIN",
    status: "QUEUED",
    activity: 0.4,
    active: false,
    color: "#b58cff",
  },
  {
    id: "sentiment",
    label: "SENTIMENT",
    status: "SCANNING",
    activity: 0.45,
    active: false,
    color: "#ff6fe5",
  },
  {
    id: "macro",
    label: "MACRO SIGNALS",
    status: "HOLDING",
    activity: 0.35,
    active: false,
    color: "#7dffb0",
  },
];

const FALLBACK_ASSETS: AssetQuote[] = [
  {
    symbol: "BTC",
    name: "Bitcoin",
    price: 68420.5,
    change24h: 1.24,
    volume: 18_400_000_000,
    accent: "#f5b94b",
  },
  {
    symbol: "ETH",
    name: "Ethereum",
    price: 3540.2,
    change24h: -0.41,
    volume: 9_800_000_000,
    accent: "#9ba6ff",
  },
  {
    symbol: "SOL",
    name: "Solana",
    price: 172.35,
    change24h: 2.86,
    volume: 3_100_000_000,
    accent: "#7dffb0",
  },
];

const FALLBACK_MARKET: MarketSnapshot = {
  asOf: "",
  provider: "local-fallback",
  live: false,
  fetchedAt: "",
  regime: "NEUTRAL",
  assets: FALLBACK_ASSETS,
  totalVolume: FALLBACK_ASSETS.reduce((sum, asset) => sum + asset.volume, 0),
  sentiment: 61,
  series: [],
};

type ApiStatus = "connecting" | "live" | "fallback";

type Metrics = {
  markets: number;
  onchain: number;
  reasoning: number;
  signal: number;
};

type SimState = {
  markets: number[];
  onchain: number[];
  reasoning: number[];
  signal: number[];
  metrics: Metrics;
  tick: number;
  phase: number;
  cycle: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function mulberry32(seed: number) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSeries(
  random: () => number,
  base: number,
  amplitude: number,
  wave = 0,
  phase = 0,
): number[] {
  const series: number[] = [];
  let value = base;
  for (let index = 0; index < BUFFER; index += 1) {
    value += (base - value) * 0.2 + (random() - 0.5) * amplitude;
    value = clamp(value, base - amplitude * 2.4, base + amplitude * 2.4);
    series.push(value + Math.sin(index * 0.36 + phase) * wave);
  }
  return series;
}

function createState(): SimState {
  const random = mulberry32(SEED);
  return {
    markets: makeSeries(random, 54, 8, 4, 0.6),
    onchain: makeSeries(random, 46, 7, 3, 2.3),
    reasoning: makeSeries(random, 52, 5, 8, 1.1),
    signal: makeSeries(random, 50, 4, 7, 3.4),
    metrics: { markets: 0.92, onchain: 3.14, reasoning: 2.8, signal: 3.2 },
    tick: 0,
    phase: 0,
    cycle: 1,
  };
}

function advanceSeries(
  series: number[],
  base: number,
  amplitude: number,
  random: () => number,
  wave = 0,
  phase = 0,
) {
  const last = series[series.length - 1] ?? base;
  const next = clamp(
    last + (base - last) * 0.2 + (random() - 0.5) * amplitude,
    base - amplitude * 2.4,
    base + amplitude * 2.4,
  );
  return [...series.slice(1), next + Math.sin((series.length + phase) * 0.36) * wave];
}

function advanceMetric(
  value: number,
  baseline: number,
  random: () => number,
  volatility: number,
) {
  return clamp(
    value + (baseline - value) * 0.28 + (random() - 0.5) * volatility,
    baseline - 0.65,
    baseline + 0.65,
  );
}

function advanceState(previous: SimState, random: () => number): SimState {
  const nextTick = previous.tick + 1;
  const nextPhase = Math.floor(nextTick / 3) % PHASES.length;
  const cycle =
    previous.cycle + (nextPhase === 0 && previous.phase !== 0 ? 1 : 0);
  return {
    markets: advanceSeries(previous.markets, 54, 8, random, 4, 0.6),
    onchain: advanceSeries(previous.onchain, 46, 7, random, 3, 2.3),
    reasoning: advanceSeries(previous.reasoning, 52, 4, random, 8, 1.1),
    signal: advanceSeries(previous.signal, 50, 3.5, random, 7, 3.4),
    metrics: {
      markets: advanceMetric(previous.metrics.markets, 0.92, random, 0.09),
      onchain: advanceMetric(previous.metrics.onchain, 3.14, random, 0.14),
      reasoning: advanceMetric(previous.metrics.reasoning, 2.8, random, 0.11),
      signal: advanceMetric(previous.metrics.signal, 3.2, random, 0.12),
    },
    tick: nextTick,
    phase: nextPhase,
    cycle,
  };
}

function fmt(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function fmtPrice(value: number) {
  if (value >= 1000) {
    return `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  }
  return `$${value.toFixed(2)}`;
}

function seriesPath(data: number[], width = 240, height = 34, pad = 2) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  return data
    .map((value, index) => {
      const x = pad + (index * (width - pad * 2)) / (data.length - 1);
      const y = height - pad - ((value - min) / range) * (height - pad * 2);
      return `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function Sparkline({
  data,
  color,
  filled = false,
  showDot = true,
  className = "",
}: {
  data: number[];
  color: string;
  filled?: boolean;
  showDot?: boolean;
  className?: string;
}) {
  const width = 240;
  const height = 34;
  const path = seriesPath(data, width, height, 2);
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const lastX = width - 2;
  const lastY = height - 2 - ((data[data.length - 1] - min) / range) * (height - 4);
  const area = `${path} L ${lastX} ${height - 2} L 2 ${height - 2} Z`;

  return (
    <svg
      className={`sim-spark ${className}`}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {filled && <path d={area} fill={color} opacity="0.09" />}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {showDot && (
        <circle cx={lastX} cy={lastY} r="1.7" fill={color} className="sim-spark-dot" />
      )}
    </svg>
  );
}

type GroupedNodePath = { color: string; d: string };

function groupStaticNodes(
  nodes: Array<{ x: number; y: number; r: number; color: string }>,
): GroupedNodePath[] {
  const byColor = new Map<string, string[]>();
  for (const node of nodes) {
    const shape = `M${(node.x - node.r).toFixed(1)} ${node.y.toFixed(1)}a${node.r.toFixed(1)} ${node.r.toFixed(1)} 0 1 0 ${(node.r * 2).toFixed(1)} 0a${node.r.toFixed(1)} ${node.r.toFixed(1)} 0 1 0 ${(-node.r * 2).toFixed(1)} 0`;
    const existing = byColor.get(node.color);
    if (existing) existing.push(shape);
    else byColor.set(node.color, [shape]);
  }
  return Array.from(byColor.entries()).map(([color, shapes]) => ({
    color,
    d: shapes.join(""),
  }));
}

const STATIC_BRANCH_NODES = groupStaticNodes(
  SIM_TREE.nodes.filter((node) => !node.hot),
);
const STATIC_ROOT_NODES = groupStaticNodes(
  SIM_TREE.rootNodes.filter((node) => !node.hot),
);
const LIVE_BRANCH_NODES = SIM_TREE.nodes.filter((node) => node.hot);
const LIVE_ROOT_NODES = SIM_TREE.rootNodes.filter((node) => node.hot);

function OrchestratedTree() {
  const tree = SIM_TREE;
  return (    <svg
      className="sim-tree-svg"
      viewBox={`0 -30 ${TREE_VIEWBOX.width} ${TREE_VIEWBOX.height + 30}`}
      preserveAspectRatio="xMidYMax meet"
      role="img"
      aria-label="A living intelligence tree: a central trunk branching into a dense network of active market and reasoning signals"
    >
      <defs>
        <radialGradient id="tree-aura" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#6d2c91" stopOpacity="0.18" />
          <stop offset="45%" stopColor="#145655" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#030706" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="450" cy="530" rx="390" ry="510" fill="url(#tree-aura)" />

      <g className="tree-roots">
        {tree.roots.map((root, index) => (
          <g key={`root-${index}`}>
            <path
              className="tree-root"
              d={root.d}
              strokeWidth={root.width}
            />
            <path
              className="tree-root-core"
              d={root.d}
              strokeWidth={Math.max(0.5, root.width * 0.3)}
            />
          </g>
        ))}
        {STATIC_ROOT_NODES.map((group) => (
          <path
            key={`root-static-${group.color}`}
            className="tree-node-static tree-root-static"
            d={group.d}
            fill={group.color}
          />
        ))}
        {LIVE_ROOT_NODES.map((node, index) => (
          <circle
            key={`root-node-${index}`}
            className={`tree-node tree-root-node tree-node--live`}
            cx={node.x}
            cy={node.y}
            r={node.r}
            fill={node.color}
            style={
              {
                "--node-delay": `${node.delay}s`,
                "--node-duration": `${node.duration}s`,
              } as CSSProperties
            }
          />
        ))}
      </g>

      <g className="tree-branches">
        {tree.branches.map((branch, index) => (
          <g key={`branch-${index}`}>
            <path
              className="tree-branch"
              d={branch.d}
              strokeWidth={branch.width}
            />
            <path
              className="tree-branch-core"
              d={branch.d}
              strokeWidth={Math.max(0.45, branch.width * 0.28)}
            />
          </g>
        ))}
      </g>

      <g className="tree-links">
        {tree.links.map((link, index) => (
          <path
            key={`link-${index}`}
            d={link.d}
            stroke={link.color}
            style={
              {
                "--link-delay": `${link.delay}s`,
                "--link-duration": `${link.duration}s`,
              } as CSSProperties
            }
          />
        ))}
      </g>

      <g className="tree-flows">
        {tree.flows.map((flow, index) => (
          <path
            key={`flow-${index}`}
            d={flow.d}
            stroke={flow.color}
            style={
              {
                "--flow-delay": `${flow.delay}s`,
                "--flow-duration": `${flow.duration}s`,
              } as CSSProperties
            }
          />
        ))}
      </g>

      <g className="tree-nodes">
        {STATIC_BRANCH_NODES.map((group) => (
          <path
            key={`node-static-${group.color}`}
            className="tree-node-static"
            d={group.d}
            fill={group.color}
          />
        ))}
        {LIVE_BRANCH_NODES.map((node, index) => (
          <circle
            key={`node-live-${index}`}
            className="tree-node tree-node--live"
            cx={node.x}
            cy={node.y}
            r={node.r}
            fill={node.color}
            style={
              {
                "--node-delay": `${node.delay}s`,
                "--node-duration": `${node.duration}s`,
              } as CSSProperties
            }
          />
        ))}
      </g>

      <g className="tree-signals">
        {tree.signals.map((signal, index) => (
          <circle
            key={`signal-${index}`}
            className="tree-signal"
            r={signal.radius}
            fill={signal.color}
            style={{ color: signal.color }}
          >
            <animateMotion
              dur={`${signal.duration}s`}
              begin={`${signal.begin}s`}
              repeatCount="indefinite"
              path={signal.d}
              keyPoints={signal.reverse ? "1;0" : undefined}
              keyTimes={signal.reverse ? "0;1" : undefined}
              calcMode={signal.reverse ? "linear" : undefined}
            />
          </circle>
        ))}
      </g>
    </svg>
  );
}

const MemoizedTree = memo(OrchestratedTree);

function RootMesh({ network }: { network?: NetworkSnapshot }) {
  const mesh = ROOT_MESH;
  const clusters = network?.clusters ?? [];
  const meshActivity = network?.activity ?? 0.62;
  return (
    <div
      className="sim-root-network"
      aria-hidden="true"
      style={
        {
          "--mesh-intensity": meshActivity,
          "--mesh-opacity": (0.3 + meshActivity * 0.34).toFixed(2),
          "--mesh-node-opacity": (0.58 + meshActivity * 0.3).toFixed(2),
        } as CSSProperties
      }
    >
      <svg
        className="sim-root-mesh-svg"
        viewBox={`0 0 ${ROOT_VIEWBOX.width} ${ROOT_VIEWBOX.height}`}
        preserveAspectRatio="xMidYMid meet"
      >
        <g className="root-halos">
          {mesh.nodes
            .filter((node) => node.hub)
            .map((node, index) => {
              const cluster = clusters[index];
              const intensity = cluster?.intensity ?? 0.6;
              return (
                <g
                  key={`root-hub-${index}`}
                  className={`root-hub-group ${
                    intensity > 0.7 ? "is-strong" : ""
                  }`}
                >
                  <circle
                    className="root-cluster-halo"
                    cx={node.x}
                    cy={node.y}
                    r={node.r * (5.2 + intensity * 2.2)}
                    fill={node.color}
                  />
                  <circle
                    className="root-hub-ring"
                    cx={node.x}
                    cy={node.y}
                    r={node.r + 3.4 + intensity * 1.2}
                    stroke={node.color}
                  />
                </g>
              );
            })}
        </g>

        <g className="root-links">
          {mesh.links.map((link, index) => (
            <path
              key={`root-link-${index}`}
              d={link.d}
              stroke={link.color}
              style={
                {
                  "--root-delay": `${link.delay}s`,
                  "--root-duration": `${link.duration}s`,
                } as CSSProperties
              }
            />
          ))}
        </g>

        <g className="root-nodes">
          {mesh.nodes.map((node, index) => (
            <circle
              key={`root-node-${index}`}
              className={`root-node ${node.hub ? "root-node--hub" : ""} ${
                node.hot ? "root-node--live" : ""
              }`}
              cx={node.x}
              cy={node.y}
              r={node.r}
              fill={node.color}
              style={
                {
                  "--root-node-delay": `${node.delay}s`,
                  "--root-node-duration": `${node.duration}s`,
                  color: node.color,
                } as CSSProperties
              }
            />
          ))}
        </g>

        <g className="root-pulses">
          {mesh.pulses.map((pulse, index) => (
            <circle
              key={`root-pulse-${index}`}
              className="root-pulse"
              r={pulse.radius}
              fill={pulse.color}
              style={{ color: pulse.color }}
            >
              <animateMotion
                dur={`${pulse.duration}s`}
                begin={`${pulse.begin}s`}
                repeatCount="indefinite"
                path={pulse.d}
                keyPoints={pulse.reverse ? "1;0" : undefined}
                keyTimes={pulse.reverse ? "0;1" : undefined}
                calcMode={pulse.reverse ? "linear" : undefined}
              />
            </circle>
          ))}
        </g>
      </svg>

      <div className="sim-root-caption">
        <span
          className="sim-root-caption-label sim-root-caption-label--left"
          style={{ color: mesh.labels[0]?.color }}
        >
          {mesh.labels[0]?.text}
        </span>
        <span
          className="sim-root-caption-label sim-root-caption-label--center"
          style={{ color: mesh.labels[2]?.color }}
        >
          {mesh.labels[2]?.text}
        </span>
        <span
          className="sim-root-caption-label sim-root-caption-label--right"
          style={{ color: mesh.labels[1]?.color }}
        >
          {mesh.labels[1]?.text}
        </span>
        <span className="sim-root-caption-stats">
          {network
            ? `MESH ${Math.round(network.activity * 100)}% / ${network.pulseRate} PPS`
            : "MESH / LINKING"}
        </span>
      </div>
    </div>
  );
}

const MemoizedRootMesh = memo(RootMesh);

function Trace({
  side,
  kind,
  label,
  value,
  data,
  color,
  meta,
  className = "",
}: {
  side: "left" | "right";
  kind: string;
  label: string;
  value: string;
  data: number[];
  color: string;
  meta: string;
  className?: string;
}) {
  return (
    <div
      className={`sim-trace sim-trace--${side} sim-trace--${kind} ${className} sim-reveal`}
    >
      <div className="sim-trace-head">
        <span className="sim-trace-label">
          <span className="sim-trace-dot" style={{ background: color }} />
          {label}
        </span>
        <span className="sim-trace-value">{value}</span>
      </div>
      <Sparkline data={data} color={color} filled />
      <span className="sim-trace-meta">{meta}</span>
    </div>
  );
}

export function TrainingSimulator() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const coarse = useCoarsePointer();
  const initialState = useMemo(createState, []);
  const [state, setState] = useState<SimState>(initialState);
  const [snapshot, setSnapshot] = useState<SpecimenSnapshot | null>(null);
  const [apiStatus, setApiStatus] = useState<ApiStatus>("connecting");
  const [paused, setPaused] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dataOpen, setDataOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inView, setInView] = useState(false);
  const [showTree, setShowTree] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const randomRef = useRef(mulberry32(SEED ^ 0x9e3779b9));
  const hasPlayed = useRef(false);

  useEffect(() => {
    if (inView) setShowTree(true);
  }, [inView]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.14 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => setDocumentVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("simulator-in-view", inView);
    return () => document.body.classList.remove("simulator-in-view");
  }, [inView]);

  useEffect(() => {
    if (!inView || !documentVisible || paused) return;
    const controller = new AbortController();
    let cancelled = false;
    let busy = false;

    const loadSnapshot = async () => {
      if (busy) return;
      busy = true;
      try {
        const response = await fetch("/api/specimen", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Specimen API returned ${response.status}`);
        }
        const data = (await response.json()) as SpecimenSnapshot;
        if (cancelled) return;
        setState({
          markets: data.series.markets,
          onchain: data.series.onchain,
          reasoning: data.series.reasoning,
          signal: data.series.signal,
          metrics: data.metrics,
          tick: data.tick,
          phase: data.phaseIndex,
          cycle: data.cycle,
        });
        setSnapshot(data);
        setApiStatus("live");
      } catch {
        if (!cancelled) setApiStatus("fallback");
      } finally {
        busy = false;
      }
    };

    void loadSnapshot();
    const interval = window.setInterval(loadSnapshot, LINK_INTERVAL);
    return () => {
      cancelled = true;
      controller.abort();
      window.clearInterval(interval);
    };
  }, [documentVisible, inView, paused, refreshKey]);

  useEffect(() => {
    if (!inView || !documentVisible || paused || apiStatus !== "fallback") return;
    const interval = window.setInterval(() => {
      setState((previous) => advanceState(previous, randomRef.current));
    }, LINK_INTERVAL);
    return () => window.clearInterval(interval);
  }, [apiStatus, documentVisible, inView, paused]);

  useEffect(() => {
    if (!dataOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDataOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [dataOpen]);

  useEffect(() => {
    if (!inView || reduced || hasPlayed.current) return;
    const section = sectionRef.current;
    if (!section) return;
    hasPlayed.current = true;
    const context = gsap.context(() => {
      gsap.from(".sim-reveal", {
        opacity: 0,
        y: 14,
        duration: 0.9,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "opacity,transform",
      });
    }, section);
    return () => context.revert();
  }, [inView, reduced]);

  useEffect(() => {
    if (reduced || coarse) return;
    const section = sectionRef.current;
    if (!section) return;
    let frame = 0;
    const handleMove = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const x = (event.clientX / window.innerWidth - 0.5) * 2;
        const y = (event.clientY / window.innerHeight - 0.5) * 2;
        section.style.setProperty("--simx", x.toFixed(3));
        section.style.setProperty("--simy", y.toFixed(3));
        frame = 0;
      });
    };
    const handleLeave = () => {
      section.style.setProperty("--simx", "0");
      section.style.setProperty("--simy", "0");
    };
    section.addEventListener("pointermove", handleMove, { passive: true });
    section.addEventListener("pointerleave", handleLeave);
    return () => {
      section.removeEventListener("pointermove", handleMove);
      section.removeEventListener("pointerleave", handleLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [coarse, reduced]);

  const phaseLabel = PHASES[state.phase];
  const phaseIndex = state.phase;
  const cycleLabel = String(state.cycle).padStart(3, "0");
  const tickLabel = String(state.tick).padStart(4, "0");
  const phaseProgress =
    apiStatus === "live" && snapshot
      ? snapshot.phaseProgress * 100
      : (((state.tick % 3) + 1) / 3) * 100;
  const sources = snapshot?.sources ?? FALLBACK_SOURCES;
  const market = snapshot?.market ?? FALLBACK_MARKET;
  const signals = snapshot?.signals;
  const [signalStage, memoryStage, correctionStage] = signals?.stages ?? [];
  const providerLabel = snapshot?.market.provider ?? "local";
  const activeFeed =
    apiStatus === "live"
      ? sources.findIndex((source) => source.active)
      : state.phase < 4
        ? state.phase
        : -1;
  const apiLabel = paused
    ? "PAUSED"
    : apiStatus === "live"
      ? "LIVE API"
      : apiStatus === "connecting"
        ? "LINKING"
        : "LOCAL";
  const providerUrl =
    providerLabel === "coingecko"
      ? "https://www.coingecko.com/en/coins/bitcoin"
      : providerLabel === "binance"
        ? "https://www.binance.com/en/markets"
        : null;
  const jsonText = JSON.stringify(
    snapshot ?? { status: apiStatus, endpoint: "/api/specimen" },
    null,
    2,
  );

  const refreshNow = () => {
    setPaused(false);
    setRefreshKey((key) => key + 1);
  };

  const copyData = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="orchestrated"
      ref={sectionRef}
      className={`simulator tree-sim ${inView ? "is-active" : ""}`}
      aria-labelledby="sim-title"
    >
      <div className="sim-ambient" aria-hidden="true" />
      <div className="sim-grid" aria-hidden="true" />
      <div className="sim-corner sim-corner--tl" aria-hidden="true" />
      <div className="sim-corner sim-corner--tr" aria-hidden="true" />
      <div className="sim-corner sim-corner--bl" aria-hidden="true" />
      <div className="sim-corner sim-corner--br" aria-hidden="true" />

      <div className="sim-shell">
        <header className="sim-head">
          <p className="sim-eyebrow">
            <span className="sim-live-dot" aria-hidden="true" />
            <span>ACT IV / THE ORCHESTRATED LAYER</span>
            <span className="sim-separator" aria-hidden="true" />
            <span className="sim-status-label">RUNTIME ACTIVE</span>
          </p>
          <h2 id="sim-title" className="sim-title sim-reveal">
            A SPECIMEN
            <br />
            THAT LEARNS.
          </h2>
          <p className="sim-lede sim-reveal">
            The orchestrated layer studies market signals, evaluates patterns, and
            refines its analytical process through continuous feedback.
          </p>
          <p className="sim-disclaimer sim-reveal">
            <span>READ-ONLY ANALYSIS</span> / LIVE MARKET DATA — NO TRADING OR MODEL TRAINING
          </p>
        </header>

        <div className="sim-cycle sim-reveal">
          <span className="sim-cycle-kicker">
            CYCLE {cycleLabel} / {phaseLabel}
          </span>
          <span className="sim-cycle-tick">
            TICK {tickLabel} {providerLabel !== "local" ? `/ ${providerLabel.toUpperCase()}` : ""}
          </span>
          <span className="sim-cycle-bar">
            <span style={{ width: `${phaseProgress}%` }} />
          </span>
          <div className="sim-actions" aria-label="Live specimen controls">
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-pressed={paused}
            >
              {paused ? "RESUME" : "PAUSE"}
            </button>
            <button type="button" onClick={refreshNow}>
              REFRESH
            </button>
            <button type="button" onClick={() => setDataOpen(true)}>
              DATA
            </button>
          </div>
        </div>

        <div className="sim-tree-stage">
          <div className="sim-tree-aura" aria-hidden="true" />
          <div className="sim-tree-breathe">
            {showTree && <MemoizedTree />}
          </div>
          <div className="sim-tree-tag sim-reveal">
            <span className="sim-tree-tag-dot" aria-hidden="true" />
            <span className="sim-tree-tag-title">AURIO CORE</span>
            <span className="sim-tree-tag-sub">ORCHESTRATED RUNTIME</span>
          </div>
        </div>

        <Trace
          side="left"
          kind="markets"
          label="MARKETS"
          value={fmt(state.metrics.markets)}
          data={state.markets}
          color="#78f7ff"
          meta={`${providerLabel.toUpperCase()} / BTC 24H`}
        />
        <Trace
          side="left"
          kind="onchain"
          label="ONCHAIN"
          value={fmt(state.metrics.onchain)}
          data={state.onchain}
          color="#b58cff"
          meta={`${providerLabel.toUpperCase()} / ETH 24H`}
        />
        <Trace
          side="right"
          kind="reasoning"
          label="REASONING"
          value={fmt(state.metrics.reasoning)}
          data={state.reasoning}
          color="#7dffb0"
          meta="MOMENTUM / DERIVED"
        />
        <Trace
          side="right"
          kind="signal"
          label="SIGNAL QUALITY"
          value={fmt(state.metrics.signal)}
          data={state.signal}
          color="#ff6fe5"
          meta="VOLATILITY / DERIVED"
        />

        <div className="sim-sources sim-reveal">
          <p className="sim-sources-head">
            INGESTION FEED <span>{apiLabel}</span>
          </p>
          <ul>
            {sources.map((source, index) => (
              <li
                key={source.id}
                className={activeFeed === index ? "is-active" : ""}
              >
                <span
                  className="sim-source-dot"
                  style={{ background: source.color }}
                  aria-hidden="true"
                />
                <span>{source.label}</span>
                <span className="sim-source-status">{source.status}</span>
              </li>
            ))}
          </ul>
          <p className="sim-sources-foot">
            {phaseLabel} / TICK {tickLabel}
          </p>
          <div className="sim-phase-track" aria-hidden="true">
            {PHASE_SHORT.map((phase, index) => (
              <span
                key={phase}
                className={phaseIndex === index ? "is-current" : ""}
                title={phase}
              />
            ))}
          </div>
          <div className="sim-market-strip">
            <p className="sim-market-head">
              MARKET SNAPSHOT{" "}
              {providerUrl ? (
                <a
                  className="sim-provider-link"
                  href={providerUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {providerLabel.toUpperCase()} ↗
                </a>
              ) : (
                <span>{providerLabel.toUpperCase()}</span>
              )}
            </p>
            {market.assets.slice(0, 3).map((asset) => (
              <div className="sim-market-row" key={asset.symbol}>
                <span className="sim-market-symbol">
                  <span
                    className="sim-market-dot"
                    style={{ background: asset.accent }}
                    aria-hidden="true"
                  />
                  {asset.symbol}
                </span>
                <span className="sim-market-price">{fmtPrice(asset.price)}</span>
                <span
                  className={`sim-market-change ${
                    asset.change24h >= 0 ? "is-up" : "is-down"
                  }`}
                >
                  {fmt(asset.change24h)}
                </span>
              </div>
            ))}
            <p className="sim-market-meta">
              SENT {market.sentiment} / VOL{" "}
              {(market.totalVolume / 1_000_000_000).toFixed(1)}B /{" "}
              {market.regime}
            </p>
          </div>
        </div>

        <div className="sim-specimen-caption sim-reveal" aria-hidden="true">
          <span>[</span> MARKET SPECIMEN / ORCHESTRATED RUNTIME <span>]</span>
        </div>

        <MemoizedRootMesh network={snapshot?.network} />

        <div className="sim-process sim-reveal">
          <div
            className={`sim-process-item ${
              signalStage && signalStage.activity > 0.55 ? "is-active" : ""
            }`}
          >
            <span>01</span>
            <strong>SIGNAL REFINEMENT</strong>
            <em>
              Filters noise and improves signal interpretation.
              <span className="sim-process-live">
                {signalStage ? signalStage.display : "PENDING"}
              </span>
            </em>
          </div>
          <div
            className={`sim-process-item ${
              memoryStage && memoryStage.activity > 0.55 ? "is-active" : ""
            }`}
          >
            <span>02</span>
            <strong>PATTERN MEMORY</strong>
            <em>
              Stores observations and compares recurring market structures.
              <span className="sim-process-live">
                {memoryStage ? memoryStage.display : "PENDING"}
              </span>
            </em>
          </div>
          <div
            className={`sim-process-item ${
              correctionStage && correctionStage.activity > 0.55
                ? "is-active"
                : ""
            }`}
          >
            <span>03</span>
            <strong>SELF-CORRECTION</strong>
            <em>
              Adjusts analytical parameters from new observations.
              <span className="sim-process-live">
                {correctionStage ? correctionStage.display : "PENDING"}
              </span>
            </em>
          </div>
          <span className="sim-process-note">
            {signals
              ? `MOM ${signals.momentum >= 0 ? "+" : ""}${signals.momentum.toFixed(2)}% / DISP ${signals.dispersion.toFixed(1)}σ / SENT ${signals.sentiment}`
              : "READ-ONLY ARCHITECTURE / LOCAL DATA"}
          </span>
        </div>

        <span className="sim-coordinate sim-coordinate--left" aria-hidden="true">
          AURIO / 04.19.2026
        </span>
        <span className="sim-coordinate sim-coordinate--right" aria-hidden="true">
          ORCHESTRATED LAYER / 0.3
        </span>

        {dataOpen && (
          <div
            className="sim-data-overlay"
            role="presentation"
            onClick={() => setDataOpen(false)}
          >
            <div
              className="sim-data-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="sim-data-title"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="sim-data-header">
                <div>
                  <p className="sim-data-eyebrow">AURIO / SPECIMEN API</p>
                  <h3 id="sim-data-title">Live data response</h3>
                </div>
                <button
                  className="sim-data-close"
                  type="button"
                  onClick={() => setDataOpen(false)}
                  aria-label="Close data panel"
                >
                  CLOSE
                </button>
              </header>

              <div className="sim-data-links">
                {["specimen", "market", "signals", "network"].map((endpoint) => (
                  <a
                    key={endpoint}
                    href={`/api/${endpoint}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    /api/{endpoint} ↗
                  </a>
                ))}
              </div>

              <p className="sim-data-note">
                Provider {providerLabel} · {paused ? "PAUSED" : apiStatus} ·{" "}
                {snapshot ? `tick ${snapshot.tick}` : "waiting for first response"}
              </p>

              <pre className="sim-data-json">{jsonText}</pre>

              <footer className="sim-data-footer">
                <span>Cache-Control: no-store</span>
                <button type="button" onClick={copyData}>
                  {copied ? "COPIED" : "COPY JSON"}
                </button>
              </footer>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
