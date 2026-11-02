"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Annotation } from "./Annotation";
import { AurioMark } from "./AurioMark";
import { SynapseLayer } from "./SynapseLayer";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";

const REALITIES = ["reality", "cyber", "blueprint"] as const;
type RealityKey = (typeof REALITIES)[number];

const REALITY_META: Record<
  RealityKey,
  { index: string; name: string; sub: string }
> = {
  reality: { index: "01", name: "REALITY", sub: "THE ORIGIN" },
  cyber: { index: "02", name: "INTELLIGENCE", sub: "THE INTELLIGENCE" },
  blueprint: { index: "03", name: "BLUEPRINT", sub: "THE ARCHITECTURE" },
};

const CORE_THREADS = [
  ["01", "ALPHA", "AUTONOMOUS MARKET INTELLIGENCE"],
  ["02", "HUNTER", "ONCHAIN DISCOVERY & RISK"],
  ["03", "FORGE", "AGENT CREATION & CONFIGURATION"],
  ["04", "SWARM", "MULTI-AGENT ANALYSIS"],
  ["05", "NETWORK", "SERVICES & COORDINATION"],
];

function formatNy(): { time: string; date: string } {
  const now = new Date();
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(now);
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/New_York",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(now);
  return { time, date };
}

function Barcode({ className = "" }: { className?: string }) {
  return <span className={`barcode ${className}`} aria-hidden="true" />;
}

function Hatch({ className = "" }: { className?: string }) {
  return <span className={`hatch ${className}`} aria-hidden="true" />;
}

function SigilRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="sigil-row">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

type InjectedWallet = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    handler: (...args: unknown[]) => void,
  ) => void;
};

type Eip6963ProviderInfo = {
  uuid: string;
  name: string;
  icon?: string;
  rdns?: string;
};

type WalletProviderDetail = {
  info: Eip6963ProviderInfo;
  provider: InjectedWallet;
};

type WalletOption = {
  id: string;
  name: string;
  icon?: string;
  provider: InjectedWallet;
};

const CHAIN_LABELS: Record<string, string> = {
  "0x1": "ETHEREUM",
  "0xaa36a7": "SEPOLIA",
  "0x89": "POLYGON",
  "0x2105": "BASE",
  "0xa4b1": "ARBITRUM",
  "0xa": "OPTIMISM",
  "0x38": "BNB CHAIN",
};

function chainLabel(chainId: string): string {
  return CHAIN_LABELS[chainId.toLowerCase()] ?? "EVM NETWORK";
}

function getInjectedWallet(): InjectedWallet | null {
  if (typeof window === "undefined") return null;
  const candidate = (window as unknown as { ethereum?: InjectedWallet }).ethereum;
  return candidate && typeof candidate.request === "function" ? candidate : null;
}

export function RealityExperience() {
  const reduced = useReducedMotion();
  const coarse = useCoarsePointer();
  const rootRef = useRef<HTMLDivElement>(null);
  const actRefs = useRef<Array<HTMLElement | null>>([]);
  const [active, setActive] = useState(0);
  const [clock, setClock] = useState({ time: "", date: "" });
  const [flash, setFlash] = useState(false);
  const flashTimer = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState({
    x: 0,
    y: 0,
    w: 1,
    h: 1,
    on: false,
  });
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletState, setWalletState] = useState<
    "idle" | "connecting" | "connected" | "unavailable" | "error"
  >("idle");
  const [walletMessage, setWalletMessage] = useState("");
  const [walletChain, setWalletChain] = useState("");
  const [walletOptions, setWalletOptions] = useState<WalletOption[]>([]);
  const [walletDialogOpen, setWalletDialogOpen] = useState(false);

  const activeKey = REALITIES[active];

  useEffect(() => {
    setClock(formatNy());
    const interval = window.setInterval(() => setClock(formatNy()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const sections = actRefs.current.filter(Boolean) as HTMLElement[];
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset.index ?? 0);
          if (!Number.isNaN(index)) setActive(index);
        }
      },
      { rootMargin: "-38% 0px -38% 0px", threshold: 0 },
    );
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || coarse) return;
    let frame = 0;
    const onPointerMove = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const root = rootRef.current;
        if (root) {
          const x = (event.clientX / window.innerWidth - 0.5) * 2;
          const y = (event.clientY / window.innerHeight - 0.5) * 2;
          root.style.setProperty("--px", x.toFixed(3));
          root.style.setProperty("--py", y.toFixed(3));
        }
        frame = 0;
      });
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [coarse, reduced]);

  const goTo = useCallback(
    (index: number) => {
      const target = actRefs.current[index];
      if (!target) return;
      setActive(index);
      setFlash(true);
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash(false), 760);
      target.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "start",
      });
    },
    [reduced],
  );

  const cycleReality = useCallback(() => {
    goTo((active + 1) % REALITIES.length);
  }, [active, goTo]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) {
        return;
      }
      if (event.key === "1" || event.key === "2" || event.key === "3") {
        event.preventDefault();
        goTo(Number(event.key) - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo]);

  useEffect(() => {
    return () => {
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
    };
  }, []);

  const onStageMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (coarse || reduced) return;
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      setLens({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        w: rect.width,
        h: rect.height,
        on: true,
      });
    },
    [coarse, reduced],
  );

  useEffect(() => {
    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent<WalletProviderDetail>).detail;
      if (!detail?.provider || !detail.info?.uuid) return;
      setWalletOptions((current) =>
        current.some((option) => option.id === detail.info.uuid)
          ? current
          : [
              ...current,
              {
                id: detail.info.uuid,
                name: detail.info.name,
                icon: detail.info.icon,
                provider: detail.provider,
              },
            ],
      );
    };

    window.addEventListener("eip6963:announceProvider", onAnnounce as EventListener);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    const fallbackTimer = window.setTimeout(() => {
      const injected = getInjectedWallet();
      if (!injected) return;
      setWalletOptions((current) =>
        current.length
          ? current
          : [{ id: "injected", name: "Browser wallet", provider: injected }],
      );
    }, 350);

    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener(
        "eip6963:announceProvider",
        onAnnounce as EventListener,
      );
    };
  }, []);

  useEffect(() => {
    if (!walletDialogOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setWalletDialogOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [walletDialogOpen]);

  useEffect(() => {
    const wallet = getInjectedWallet();
    if (!wallet) return;
    let cancelled = false;
    void wallet
      .request({ method: "eth_accounts" })
      .then((accounts) => {
        if (cancelled || !Array.isArray(accounts)) return;
        const address = accounts.find(
          (account): account is string => typeof account === "string",
        );
        if (address) {
          setWalletAddress(address);
          setWalletState("connected");
          setWalletMessage("");
        }
      })
      .catch(() => undefined);

    void wallet
      .request({ method: "eth_chainId" })
      .then((chainId) => {
        if (!cancelled && typeof chainId === "string") {
          setWalletChain(chainId);
        }
      })
      .catch(() => undefined);

    const onAccountsChanged = (...args: unknown[]) => {
      const accounts = args[0];
      if (!Array.isArray(accounts)) return;
      const address = accounts.find(
        (account): account is string => typeof account === "string",
      );
      setWalletAddress(address ?? null);
      setWalletState(address ? "connected" : "idle");
      setWalletMessage("");
    };
    const onChainChanged = (...args: unknown[]) => {
      const chainId = args[0];
      if (typeof chainId === "string") setWalletChain(chainId);
    };
    wallet.on?.("accountsChanged", onAccountsChanged);
    wallet.on?.("chainChanged", onChainChanged);
    return () => {
      cancelled = true;
      wallet.removeListener?.("accountsChanged", onAccountsChanged);
      wallet.removeListener?.("chainChanged", onChainChanged);
    };
  }, []);

  const connectWallet = () => {
    if (walletAddress) {
      setWalletAddress(null);
      setWalletState("idle");
      setWalletMessage("");
      setWalletChain("");
      return;
    }
    setWalletMessage("");
    setWalletDialogOpen(true);
    setWalletOptions((current) => {
      if (current.length) return current;
      const injected = getInjectedWallet();
      return injected
        ? [{ id: "injected", name: "Browser wallet", provider: injected }]
        : current;
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("eip6963:requestProvider"));
    }
  };

  const connectWithOption = async (option: WalletOption) => {
    if (walletState === "connecting") return;
    setWalletState("connecting");
    setWalletMessage("");
    try {
      const accounts = await option.provider.request({
        method: "eth_requestAccounts",
      });
      const address = Array.isArray(accounts)
        ? accounts.find(
            (account): account is string => typeof account === "string",
          )
        : null;
      if (!address) throw new Error("No account returned");

      const chainId = await option.provider
        .request({ method: "eth_chainId" })
        .catch(() => null);

      setWalletAddress(address);
      setWalletChain(typeof chainId === "string" ? chainId : "");
      setWalletState("connected");
      setWalletMessage("");
      setWalletDialogOpen(false);
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? Number((error as { code?: unknown }).code)
          : 0;
      setWalletState("idle");
      setWalletMessage(
        code === 4001 ? "Connection cancelled." : "Connection failed. Try again.",
      );
    }
  };

  const walletHost =
    typeof window !== "undefined"
      ? `${window.location.host}${window.location.pathname}`
      : "aurio.here";
  const walletHref =
    typeof window !== "undefined" ? window.location.href : "https://aurio.here";
  const metamaskLink = `https://metamask.app.link/dapp/${walletHost}`;
  const coinbaseLink = `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(
    walletHref,
  )}`;

  const shortWallet = walletAddress
    ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`
    : "";

  const meta = REALITY_META[activeKey];

  const year = useMemo(() => new Date().getFullYear(), []);

  return (
    <div
      ref={rootRef}
      className="reality"
      data-reality={activeKey}
      data-active={active}
    >
      <a className="skip-link" href="#reality-main">
        Skip to the AURIO experience
      </a>

      <header className="chrome">
        <div className="chrome-left">
          <a className="chrome-brand" href="#reality" aria-label="AURIO home">
            AURIO
          </a>
          <span className="chrome-brand-sub micro">
            AGENTIC FINANCE <span aria-hidden="true">/</span> PRE-RELEASE
          </span>
          <a
            className="chrome-docs micro"
            href="/docs"
            aria-label="Read AURIO documentation"
          >
            DOCS
          </a>
        </div>

        <div className="chrome-center">
          <button
            type="button"
            className="reality-toggle"
            onClick={cycleReality}
            aria-label="Change reality — move to the next AURIO reality"
          >
            <span className="reality-toggle-bracket" aria-hidden="true">
              [
            </span>
            <span>CHANGE REALITY</span>
            <span className="reality-toggle-bracket" aria-hidden="true">
              ]
            </span>
          </button>
          <AurioMark className="chrome-mark" />
        </div>

        <div className="chrome-right">
          <a className="chrome-enter micro" href="/app">
            ENTER AURIO <span aria-hidden="true">↗</span>
          </a>
          <div className="chrome-clock">
            <span className="chrome-clock-label micro">LOCAL TIME</span>
            <span className="chrome-clock-value" suppressHydrationWarning>
              NYC {clock.time || "--:--"}
            </span>
          </div>
          <span className="chrome-date micro" suppressHydrationWarning>
            {clock.date || "PRE-RELEASE"}
          </span>
        </div>
      </header>

      <nav className="act-rail" aria-label="AURIO realities">
        <span className="act-rail-label micro">REALITY INDEX</span>
        {REALITIES.map((key, index) => {
          const item = REALITY_META[key];
          const isActive = index === active;
          return (
            <button
              key={key}
              type="button"
              className={`act-rail-item ${isActive ? "is-active" : ""}`}
              onClick={() => goTo(index)}
              aria-current={isActive ? "true" : undefined}
            >
              <span className="act-rail-num">{item.index}</span>
              <span className="act-rail-name">{item.name}</span>
              <span className="act-rail-dot" aria-hidden="true" />
            </button>
          );
        })}
      </nav>

      <main id="reality-main">
        {/* ---------------------------------------------------------- ACT I */}
        <section
          id="reality"
          ref={(node) => {
            actRefs.current[0] = node;
          }}
          data-index="0"
          className={`act act--reality ${active === 0 ? "is-active" : ""}`}
          aria-labelledby="reality-title"
        >
          <div className="act-grid" aria-hidden="true" />
          <div className="act-frame" aria-hidden="true" />

          <div className="act-content">
            <div className="title-block reveal" style={{ "--delay": "0.05s" } as React.CSSProperties}>
              <p className="eyebrow micro">
                <span>ACT I</span>
                <span className="eyebrow-rule" aria-hidden="true" />
                <span>THE ORIGIN</span>
              </p>
              <h1 id="reality-title" className="display display--reality">
                REALITY
                <sup className="title-note mi" aria-hidden="true">
                  AURIO / 01
                </sup>
                <br />
                BY DESIGN.
              </h1>
              <p className="lede reveal" style={{ "--delay": "0.15s" } as React.CSSProperties}>
                An agentic finance stack, grown from first principles.
                <br />
                Five systems. One runtime. Nothing is live yet.
              </p>
              <div
                className="reality-actions reveal"
                style={{ "--delay": "0.19s" } as React.CSSProperties}
              >
                <a className="reality-enter" href="/app">
                  ENTER AURIO <span aria-hidden="true">↗</span>
                </a>
                <button
                  className={`wallet-connect ${
                    walletState === "connected" ? "is-connected" : ""
                  }`}
                  type="button"
                  onClick={connectWallet}
                  aria-pressed={walletState === "connected"}
                  disabled={walletState === "connecting"}
                >
                  <span className="wallet-dot" aria-hidden="true" />
                  {walletState === "connecting"
                    ? "CONNECTING…"
                    : walletAddress
                      ? `DISCONNECT ${shortWallet}`
                      : "CONNECT WALLET"}
                </button>
              </div>
              {walletAddress ? (
                <p
                  className="wallet-status wallet-status--network micro"
                  role="status"
                  aria-live="polite"
                >
                  CONNECTED /{" "}
                  {walletChain ? chainLabel(walletChain) : "EVM NETWORK"}
                </p>
              ) : walletMessage ? (
                <p
                  className="wallet-status micro"
                  role="status"
                  aria-live="polite"
                >
                  {walletMessage}
                </p>
              ) : null}

              {walletDialogOpen ? (
                <div
                  className="wallet-modal"
                  role="presentation"
                  onClick={() => setWalletDialogOpen(false)}
                >
                  <div
                    className="wallet-modal-card"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="wallet-modal-title"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="wallet-modal-head">
                      <span id="wallet-modal-title" className="micro">
                        CONNECT A WALLET
                      </span>
                      <button
                        type="button"
                        className="wallet-modal-close"
                        onClick={() => setWalletDialogOpen(false)}
                        autoFocus
                      >
                        CLOSE
                      </button>
                    </div>

                    <p className="wallet-modal-copy micro">
                      AURIO reads your public address and network. It never asks
                      for a seed phrase or a signature.
                    </p>

                    {walletOptions.length ? (
                      <div className="wallet-options">
                        {walletOptions.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            className="wallet-option"
                            onClick={() => void connectWithOption(option)}
                            disabled={walletState === "connecting"}
                          >
                            {option.icon ? (
                              <img
                                className="wallet-option-icon"
                                src={option.icon}
                                alt=""
                                width={22}
                                height={22}
                              />
                            ) : (
                              <span
                                className="wallet-option-mark"
                                aria-hidden="true"
                              />
                            )}
                            <span className="wallet-option-copy">
                              <span className="wallet-option-name">
                                {option.name}
                              </span>
                              <span className="wallet-option-meta">
                                BROWSER WALLET / EVM
                              </span>
                            </span>
                            <span className="wallet-option-cta">
                              {walletState === "connecting"
                                ? "CONNECTING"
                                : "CONNECT"}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="wallet-modal-empty micro">
                        No browser wallet detected. Open AURIO inside a wallet
                        app below.
                      </p>
                    )}

                    <div className="wallet-mobile">
                      <span className="wallet-mobile-label micro">
                        OR OPEN IN A WALLET APP
                      </span>
                      <a
                        className="wallet-mobile-link"
                        href={metamaskLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        METAMASK MOBILE <span aria-hidden="true">↗</span>
                      </a>
                      <a
                        className="wallet-mobile-link"
                        href={coinbaseLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        COINBASE WALLET <span aria-hidden="true">↗</span>
                      </a>
                    </div>

                    {walletMessage ? (
                      <p
                        className="wallet-modal-error micro"
                        role="status"
                        aria-live="polite"
                      >
                        {walletMessage}
                      </p>
                    ) : null}

                    <p className="wallet-modal-foot micro">
                      NO SEED PHRASE / NO TRANSACTION SIGNING
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            <div
              className="specimen specimen--island reveal"
              style={{ "--delay": "0.1s" } as React.CSSProperties}
            >
              <div className="specimen-orbit" aria-hidden="true" />
              <div className="specimen-glow specimen-glow--warm" aria-hidden="true" />
              <div className="island-motion">
                <div className="island-shadow" aria-hidden="true" />
                <div className="island-spin">
                  <img
                    className="specimen-image specimen-image--island"
                    src="/assets/reality/island-specimen.png"
                    alt="A florae specimen growing from a floating rock, displayed in a glass vitrine"
                    width={1600}
                    height={1400}
                    draggable={false}
                  />
                  <div className="island-vitrine" aria-hidden="true">
                    <span className="vitrine-frame" />
                    <span className="vitrine-reflection" />
                    <span className="vitrine-gleam" />
                  </div>
                  <SynapseLayer />
                </div>
              </div>
              <span className="specimen-tag micro">
                SPECIMEN 001 <span aria-hidden="true">/</span> BOTANICA DIGITALIS
              </span>
            </div>

            <Annotation
              className="ann ann--reality-left reveal"
              direction="right"
              lineLength={168}
              label={
                <>
                  FROM FIRST PRINCIPLES,
                  <br />
                  SYSTEM DESIGN DRAWS
                  <br />
                  ITS STRENGTH
                </>
              }
              style={{ "--delay": "0.25s" } as React.CSSProperties}
            />
            <Annotation
              className="ann ann--reality-top reveal"
              direction="down"
              lineLength={128}
              label={
                <>
                  WHERE INTELLIGENCE
                  <br />
                  BRANCHES INTO
                  <br />
                  MARKET REALITY
                </>
              }
              style={{ "--delay": "0.3s" } as React.CSSProperties}
            />

            <div
              className="card card--spec reveal"
              style={{ "--delay": "0.32s" } as React.CSSProperties}
            >
              <div className="card-head">
                <span>AURIO</span>
                <span className="micro">{year} / 001</span>
              </div>
              <div className="card-rule" />
              <div className="spec-name">AURIO</div>
              <div className="micro spec-etymology">
                AU <span aria-hidden="true">(GOLD)</span> + RIO{" "}
                <span aria-hidden="true">(RIVER)</span>
                <br />→ THE CURRENT OF VALUE
              </div>
              <div className="card-rule" />
              <SigilRow label="STACK" value="FIVE SYSTEMS" />
              <SigilRow label="RUNTIME" value="PRE-RELEASE" />
              <SigilRow label="MODE" value="AGENTIC" />
              <Barcode className="card-barcode" />
            </div>

            <div
              className="card card--threads reveal"
              style={{ "--delay": "0.38s" } as React.CSSProperties}
            >
              <div className="card-head card-head--dark">
                <span>[ CORE THREADS OF THE STACK ]</span>
                <span className="micro">05</span>
              </div>
              <div className="threads-body">
                <div className="threads-glyph" aria-hidden="true">
                  <span className="glyph-ring" />
                  <span className="glyph-star">✳</span>
                  <Hatch />
                </div>
                <ol className="threads-list">
                  {CORE_THREADS.map(([num, name, detail]) => (
                    <li key={name}>
                      <span className="thread-index">{num}.</span>
                      <span className="thread-main">
                        <span className="thread-name">{name}</span>
                        <span className="thread-detail micro">{detail}</span>
                      </span>
                      <Hatch className="thread-hatch" />
                    </li>
                  ))}
                </ol>
              </div>
              <div className="card-rule" />
              <div className="threads-foot micro">
                <span>COORDINATE 48.813 / 2.351</span>
                <Barcode />
              </div>
            </div>

            <aside
              className="card card--statement reveal"
              style={{ "--delay": "0.44s" } as React.CSSProperties}
              aria-label="About AURIO"
            >
              <div className="window-bar">
                <span>A STACK — NOT A TOOL</span>
                <span className="window-close" aria-hidden="true">
                  ×
                </span>
              </div>
              <p>
                AURIO is being designed as a coordinated environment for
                autonomous financial agents. Five systems, one runtime, and a
                single current of intent.
              </p>
              <p className="micro statement-note">
                The experience layer is live. The agents are not. This is a
                pre-release world-building surface.
              </p>
              <div className="statement-foot">
                <button type="button" className="text-link" onClick={() => goTo(1)}>
                  VIEW THE STACK <span aria-hidden="true">→</span>
                </button>
                <div className="pill-row">
                  <span className="pill">PRE-RELEASE</span>
                  <span className="pill">ONCHAIN</span>
                </div>
              </div>
            </aside>

            <span className="axis axis--left micro" aria-hidden="true">
              25.28
            </span>
            <span className="axis axis--right micro" aria-hidden="true">
              74.72
            </span>
          </div>

          <div className="panel-meta panel-meta--dark">
            <span>AURIO</span>
            <button type="button" className="panel-meta-toggle" onClick={cycleReality}>
              [ CHANGE REALITY ]
            </button>
            <span className="panel-meta-right">
              SPECIMEN 001 <span aria-hidden="true">/</span> {meta.name} <span aria-hidden="true">/</span> {clock.date || "2026"}
            </span>
          </div>
        </section>

        {/* ---------------------------------------------------------- ACT II */}
        <section
          id="intelligence"
          ref={(node) => {
            actRefs.current[1] = node;
          }}
          data-index="1"
          className={`act act--cyber ${active === 1 ? "is-active" : ""}`}
          aria-labelledby="intelligence-title"
        >
          <div className="cyber-grid" aria-hidden="true" />
          <div className="cyber-rings" aria-hidden="true">
            <svg viewBox="0 0 1200 1200" preserveAspectRatio="xMidYMid slice">
              <circle cx="600" cy="600" r="210" />
              <circle cx="600" cy="600" r="390" />
              <circle cx="600" cy="600" r="560" strokeDasharray="2 14" />
              <path d="M600 20V180M600 1020V1180M20 600H180M1020 600H1180" />
            </svg>
          </div>

          <div className="act-content">
            <div className="title-block title-block--cyber reveal" style={{ "--delay": "0.05s" } as React.CSSProperties}>
              <p className="eyebrow eyebrow--green micro">
                <span>ACT II</span>
                <span className="eyebrow-rule" aria-hidden="true" />
                <span>THE INTELLIGENCE</span>
                <span className="eyebrow-live">
                  <span className="live-dot" aria-hidden="true" /> LIVE FRAME
                </span>
              </p>
              <h1 id="intelligence-title" className="display display--cyber">
                INTELLIGENCE,
                <br />
                DEPLOYED.
              </h1>
              <p className="cyber-subline micro">THE SYSTEM, IN MOTION.</p>
            </div>

            <div
              className="specimen specimen--cyber reveal"
              style={{ "--delay": "0.12s" } as React.CSSProperties}
            >
              <div className="cyber-aura" aria-hidden="true" />
              <div className="cyber-stage">
                <img
                  className="specimen-image specimen-image--wire"
                  src="/assets/reality/bloom-wire-cyber.png"
                  alt=""
                  width={881}
                  height={849}
                  draggable={false}
                  aria-hidden="true"
                />
                <img
                  className="specimen-image specimen-image--glass"
                  src="/assets/reality/bloom-cyber-photo.png"
                  alt="An iridescent botanical specimen representing the AURIO intelligence layer"
                  width={659}
                  height={526}
                  draggable={false}
                />
                <div className="cyber-scan" aria-hidden="true" />
              </div>
              <span className="specimen-tag specimen-tag--green micro">
                AURIO / INCARNATION 002 <span aria-hidden="true">/</span> THE INTELLIGENCE
              </span>
            </div>

            <Annotation
              className="ann ann--cyber-left reveal"
              direction="right"
              lineLength={150}
              tone="light"
              label={
                <>
                  ALPHA
                  <br />
                  AUTONOMOUS MARKET
                  <br />
                  INTELLIGENCE
                </>
              }
              style={{ "--delay": "0.25s" } as React.CSSProperties}
            />

            <div className="cyber-iconbox reveal" style={{ "--delay": "0.3s" } as React.CSSProperties} aria-hidden="true">
              <span className="icon-arrow">↓</span>
              <span className="micro">INTENT</span>
            </div>

            <div
              className="card card--cyber reveal"
              style={{ "--delay": "0.32s" } as React.CSSProperties}
            >
              <div className="cyber-card-title">
                <span>AURIO</span>
                <span className="cyber-card-pill">AGENTIC STACK</span>
              </div>
              <div className="cyber-rule" />
              <ol className="cyber-stack">
                <li>
                  <span>01 / AGENTIC INTELLIGENCE</span>
                  <span className="cyber-stack-detail micro">Agents that reason over markets.</span>
                </li>
                <li>
                  <span>02 / ONCHAIN DISCOVERY</span>
                  <span className="cyber-stack-detail micro">Signals found before the block.</span>
                </li>
                <li>
                  <span>03 / EXECUTION</span>
                  <span className="cyber-stack-detail micro">Intent, routed with precision.</span>
                </li>
              </ol>
              <div className="cyber-rule" />
              <div className="cyber-card-foot">
                <span className="live-pill">
                  <span className="live-dot" aria-hidden="true" /> PRE-RELEASE
                </span>
                <a className="cyber-enter" href="/app">
                  ENTER AURIO <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <div
              className="cyber-code reveal"
              style={{ "--delay": "0.36s" } as React.CSSProperties}
            >
              <span className="micro">[ CORE THREADS OF THE SYSTEM ]</span>
              <div className="cyber-code-row">
                <Hatch />
                <span className="micro">
                  ALPHA <span aria-hidden="true">/</span> HUNTER <span aria-hidden="true">/</span> FORGE
                  <br />
                  SWARM <span aria-hidden="true">/</span> NETWORK
                </span>
                <span className="cyber-code-num">05</span>
              </div>
            </div>

            <div
              className="visor-card reveal"
              style={{ "--delay": "0.4s" } as React.CSSProperties}
            >
              <span className="visor-connector" aria-hidden="true" />
              <div className="visor-head">
                <span className="micro">AURIO / HUNTER</span>
                <span className="visor-id">001 / DISCOVERY</span>
              </div>
              <div className="visor-scan" aria-hidden="true">
                <span className="visor-scan-node" />
                <span className="visor-scan-reticle" />
              </div>
              <div className="visor-foot">
                <span className="visor-dot" aria-hidden="true" />
                <span className="micro">SIGNAL LOCKED / PRE-RELEASE</span>
                <span className="visor-code">SCAN / R-02</span>
              </div>
            </div>

            <aside
              className="cyber-note reveal"
              style={{ "--delay": "0.46s" } as React.CSSProperties}
            >
              <div className="window-bar window-bar--green">
                <span>A SPECIMEN OF THE STACK</span>
                <span className="window-close" aria-hidden="true">
                  ×
                </span>
              </div>
              <p>
                A single organism, rendered through the AURIO runtime. The flower
                is not decoration — it is the interface: organic, precise, and
                continuously re-reading its environment.
              </p>
              <button type="button" className="text-link text-link--green" onClick={() => goTo(2)}>
                READ THE RECORD <span aria-hidden="true">→</span>
              </button>
            </aside>

            <span className="cyber-coord micro" aria-hidden="true">
              40.7128° N / 74.0060° W
            </span>
            <span className="cyber-vertical micro" aria-hidden="true">
              READING / NO WALLET CONNECTED
            </span>
          </div>

          <div className="panel-meta panel-meta--cyber">
            <span>AURIO</span>
            <button type="button" className="panel-meta-toggle" onClick={cycleReality}>
              [ CHANGE REALITY ]
            </button>
            <span className="panel-meta-right">
              SPECIMEN 002 <span aria-hidden="true">/</span> INTELLIGENCE <span aria-hidden="true">/</span> {clock.time || "--:--"} NYC
            </span>
          </div>
        </section>

        {/* --------------------------------------------------------- ACT III */}
        <section
          id="blueprint"
          ref={(node) => {
            actRefs.current[2] = node;
          }}
          data-index="2"
          className={`act act--blueprint ${active === 2 ? "is-active" : ""}`}
          aria-labelledby="blueprint-title"
        >
          <div className="blueprint-grid" aria-hidden="true" />
          <div className="blueprint-halftone" aria-hidden="true" />

          <div className="act-content">
            <div className="title-block title-block--blueprint reveal" style={{ "--delay": "0.05s" } as React.CSSProperties}>
              <p className="eyebrow eyebrow--blue micro">
                <span>ACT III</span>
                <span className="eyebrow-rule" aria-hidden="true" />
                <span>THE ARCHITECTURE</span>
                <span className="blueprint-scan-label">SCAN 003 / ACTIVE</span>
              </p>
              <h1 id="blueprint-title" className="display display--blueprint">
                FROM OBSERVATION
                <br />
                TO INTELLIGENCE.
              </h1>
              <p className="blueprint-sub micro">
                EVERY INTENT LEAVES A TRACE. THE SYSTEM KEEPS ITS RECORD.
              </p>
            </div>

            <div
              className="specimen specimen--blueprint reveal"
              style={{ "--delay": "0.12s" } as React.CSSProperties}
              ref={stageRef}
              onPointerMove={onStageMove}
              onPointerLeave={() => setLens((current) => ({ ...current, on: false }))}
            >
              <div className="blueprint-ruler blueprint-ruler--top" aria-hidden="true">
                <span>0</span>
                <span>10</span>
                <span>20</span>
                <span>30</span>
              </div>
              <div className="blueprint-ruler blueprint-ruler--side" aria-hidden="true">
                <span>0</span>
                <span>10</span>
                <span>20</span>
                <span>30</span>
              </div>
              <div className="blueprint-stage">
                <img
                  className="specimen-image specimen-image--blueprint"
                  src="/assets/reality/bloom-blueprint-dots.png"
                  alt="Bluepoint scan of the AURIO flower specimen, rendered as contour lines and point data"
                  width={881}
                  height={849}
                  draggable={false}
                />
                <div className="blueprint-scanline" aria-hidden="true" />
                <div className="blueprint-crosshair" aria-hidden="true" />
                {lens.on && (
                  <div
                    className="magnifier"
                    aria-hidden="true"
                    style={{
                      left: lens.x,
                      top: lens.y,
                      backgroundImage:
                        "url(/assets/reality/bloom-blueprint-dots.png)",
                      backgroundSize: `${lens.w * 2.2}px ${lens.h * 2.2}px`,
                      backgroundPosition: `${-(lens.x * 2.2 - 74)}px ${-(lens.y * 2.2 - 74)}px`,
                    }}
                  >
                    <span className="magnifier-plus">+</span>
                  </div>
                )}
              </div>
              <span className="blueprint-tag">AURIO</span>
              <span className="specimen-tag specimen-tag--blue micro">
                SPECIMEN 003 <span aria-hidden="true">/</span> THE RECORD
              </span>
            </div>

            <div
              className="card card--construction reveal"
              style={{ "--delay": "0.26s" } as React.CSSProperties}
            >
              <div className="blue-card-head">
                <span>CONSTRUCTION</span>
                <span className="micro">03 / 04</span>
              </div>
              <p className="construction-kicker">
                FROM OBSERVATION TO INTELLIGENCE.
              </p>
              <div className="construction-pipeline">
                <span className="pipeline-line" aria-hidden="true" />
                <ol>
                  <li>
                    <span className="pipeline-index">01</span>
                    <span className="pipeline-copy">
                      <strong>OBSERVE</strong>
                      <span>Collect sourced market observations.</span>
                    </span>
                  </li>
                  <li>
                    <span className="pipeline-index">02</span>
                    <span className="pipeline-copy">
                      <strong>ANALYZE</strong>
                      <span>Compute transparent deterministic indicators.</span>
                    </span>
                  </li>
                  <li>
                    <span className="pipeline-index">03</span>
                    <span className="pipeline-copy">
                      <strong>RECORD</strong>
                      <span>Store timestamped results, evidence, and agent history.</span>
                    </span>
                  </li>
                  <li>
                    <span className="pipeline-index">04</span>
                    <span className="pipeline-copy">
                      <strong>OPERATE</strong>
                      <span>Execute configured read-only analytical tasks on a schedule.</span>
                    </span>
                  </li>
                </ol>
              </div>
              <div className="construction-explanation">
                <p>
                  AURIO structures financial intelligence as a reproducible
                  transformation of observed market states. Given an input vector
                  x(t), the analytical layer computes s(t) = f(x(t)), where f
                  represents inspectable signal calculations rather than an
                  opaque prediction mechanism. Each result retains its source,
                  timestamp, and configuration.
                </p>
                <p>
                  The agent runtime extends this process through scheduled
                  evaluation and persistent records. Each execution produces a
                  verifiable analytical artifact that can be compared with prior
                  observations. This separates data acquisition, signal
                  interpretation, and controlled operation while establishing
                  the foundation for future agent orchestration.
                </p>
              </div>
              <div className="construction-window">
                <svg viewBox="0 0 210 150" aria-hidden="true">
                  <g stroke="currentColor" fill="none" strokeWidth="0.7" opacity="0.55">
                    <path d="M14 136H196M14 136V12M14 30H196M14 60H196M14 90H196M14 118H196" strokeDasharray="1 5" />
                    <path d="M40 118L58 92L78 100L96 68L118 80L140 52L164 60L184 38" strokeOpacity="0.9" />
                    <circle cx="96" cy="68" r="2.4" fill="currentColor" stroke="none" />
                    <circle cx="140" cy="52" r="2.4" fill="currentColor" stroke="none" />
                    <path d="M44 124L62 112M62 112L44 124" />
                    <rect x="120" y="20" width="58" height="28" rx="1" />
                    <path d="M126 26H172M126 33H160M126 40H168" />
                    <path d="M150 84L170 72L190 86L170 98Z" />
                    <path d="M170 98V132M150 84V120M190 86V122" strokeDasharray="2 3" />
                  </g>
                </svg>
                <span className="construction-cursor" aria-hidden="true">
                  ✥
                </span>
              </div>
              <div className="construction-rows">
                <SigilRow label="INPUT" value="OBSERVATIONS x(t)" />
                <SigilRow label="OUTPUT" value="SIGNALS s(t)" />
                <SigilRow label="RECORD" value="SOURCE + TIME + CONFIG" />
              </div>
              <Barcode className="card-barcode" />
              <span className="blue-legend micro">[ PIPELINE / INSPECTABLE ]</span>
            </div>

            <div className="blue-right-stack">
              <div
                className="blue-card blue-card--swarm reveal"
                style={{ "--delay": "0.3s" } as React.CSSProperties}
                aria-hidden="true"
              >
                <div className="blue-mini-head">
                  <span>SWARM</span>
                  <span className="micro">MULTI-AGENT</span>
                </div>
                <svg viewBox="0 0 150 90" className="swarm-glyph">
                  <g fill="none" stroke="currentColor" strokeWidth="0.8">
                    <circle cx="75" cy="18" r="7" />
                    <path d="M75 25V46M67 52L75 44L83 52M75 46L58 66M75 46L92 66M58 66V78M92 66V78" />
                    <path d="M48 20H62M88 20H102M48 28H60M90 28H102" strokeDasharray="2 3" />
                    <path d="M118 72L134 56M134 56V66M134 56H124" />
                  </g>
                </svg>
                <div className="blue-mini-foot">
                  <span className="micro">COORDINATED / 005</span>
                  <span className="blue-arrow">↗</span>
                </div>
              </div>

              <div
                className="blue-card blue-card--forge reveal"
                style={{ "--delay": "0.34s" } as React.CSSProperties}
                aria-hidden="true"
              >
                <div className="blue-mini-head">
                  <span>FORGE</span>
                  <span className="micro">BUILD / CONFIG</span>
                </div>
                <svg viewBox="0 0 150 66" className="forge-glyph">
                  <g fill="none" stroke="currentColor" strokeWidth="0.7">
                    <path d="M12 56H138M12 56V10M12 22H50M12 34H50M12 46H50" strokeDasharray="1 4" />
                    <path d="M62 50L74 42L86 46L98 30L110 36L122 22L134 28" />
                    <circle cx="98" cy="30" r="2" fill="currentColor" />
                    <path d="M132 40L144 30M144 30V38M144 30H136" />
                  </g>
                </svg>
                <div className="blue-mini-foot">
                  <span className="micro">BUILD 08 / 12</span>
                  <span className="blue-arrow">↗</span>
                </div>
              </div>

              <div
                className="blue-card blue-card--scan reveal"
                style={{ "--delay": "0.38s" } as React.CSSProperties}
              >
                <div className="blue-mini-head">
                  <span>THE AUDIT RECORD</span>
                  <span className="micro">RUN RECORD</span>
                </div>
                <p className="blue-scan-lead">
                  AURIO STORES THE DATA AND FINDINGS GENERATED BY ITS AGENTS.
                </p>
                <p>
                  Each run retains its public market source, source timestamp,
                  configuration and computed signal output as a persistent
                  analytical artifact.
                </p>
                <dl className="audit-fields">
                  <div>
                    <dt>DATA SOURCE</dt>
                    <dd>Provider + live/stale state</dd>
                  </div>
                  <div>
                    <dt>TIMESTAMP</dt>
                    <dd>Source and run time</dd>
                  </div>
                  <div>
                    <dt>AGENT CONFIGURATION</dt>
                    <dd>Symbols, cadence, thresholds</dd>
                  </div>
                  <div>
                    <dt>SIGNAL OUTPUT</dt>
                    <dd>Indicators + rule findings</dd>
                  </div>
                  <div>
                    <dt>RUN HISTORY</dt>
                    <dd>Persistent executed analyses</dd>
                  </div>
                </dl>
                <a className="blue-scan-enter" href="/app">
                  ENTER AGENT CONSOLE <span aria-hidden="true">→</span>
                </a>
                <button type="button" className="text-link text-link--blue" onClick={() => goTo(0)}>
                  RETURN TO REALITY <span aria-hidden="true">→</span>
                </button>
                <span className="magnifier-icon" aria-hidden="true">
                  ⌕
                </span>
              </div>
            </div>

            <div className="blueprint-note micro reveal" style={{ "--delay": "0.42s" } as React.CSSProperties}>
              <span>[ AURIO — BLUEPRINT REALITY ]</span>
              <span>
                AURIO IS A PRE-RELEASE SYSTEM. NOTHING HERE CONNECTS A WALLET.
                THE AGENTS ARE IN DEVELOPMENT.
              </span>
              <Barcode />
            </div>

            <span className="axis axis--blue-left micro" aria-hidden="true">
              X 048.813
            </span>
            <span className="axis axis--blue-right micro" aria-hidden="true">
              Y 002.351
            </span>
          </div>

          <div className="panel-meta panel-meta--blueprint">
            <span>AURIO</span>
            <button type="button" className="panel-meta-toggle" onClick={cycleReality}>
              [ CHANGE REALITY ]
            </button>
            <span className="panel-meta-right">
              SPECIMEN 003 <span aria-hidden="true">/</span> BLUEPRINT <span aria-hidden="true">/</span> {clock.date || "2026"}
            </span>
          </div>
        </section>
      </main>

      <div className={`reality-flash ${flash ? "is-flashing" : ""}`} aria-hidden="true">
        <span className="flash-bar" />
        <span className="flash-grid" />
        <span className="flash-label">CHANGING REALITY</span>
      </div>

      <div className="grain-overlay" aria-hidden="true" />

      <p className="sr-only" role="status" aria-live="polite">
        {`AURIO ${meta.name} reality. ${meta.sub}. Use Change Reality to move to the next mode.`}
      </p>
    </div>
  );
}
