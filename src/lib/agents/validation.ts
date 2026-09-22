import type { AgentSymbol, AgentThresholds } from "./types";

export type AgentInput = {
  name: string;
  mission: string;
  symbols: AgentSymbol[];
  cadenceSeconds: number;
  thresholds: AgentThresholds;
};

const ALLOWED_SYMBOLS: AgentSymbol[] = ["BTC", "ETH", "SOL"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function validateAgentInput(
  body: unknown,
): { ok: true; value: AgentInput } | { ok: false; error: string } {
  if (!isRecord(body)) return { ok: false, error: "Request body must be an object" };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: "Name must be between 2 and 80 characters" };
  }

  const mission =
    typeof body.mission === "string" ? body.mission.trim().slice(0, 600) : "";

  if (!Array.isArray(body.symbols)) {
    return { ok: false, error: "Symbols must be an array" };
  }
  const symbols = Array.from(
    new Set(
      body.symbols
        .filter((symbol): symbol is string => typeof symbol === "string")
        .map((symbol) => symbol.toUpperCase())
        .filter((symbol): symbol is AgentSymbol =>
          ALLOWED_SYMBOLS.includes(symbol as AgentSymbol),
        ),
    ),
  );
  if (symbols.length === 0) {
    return { ok: false, error: "Select at least one symbol (BTC, ETH or SOL)" };
  }

  const cadenceSeconds = finiteNumber(body.cadenceSeconds);
  if (
    cadenceSeconds === null ||
    !Number.isInteger(cadenceSeconds) ||
    cadenceSeconds < 30 ||
    cadenceSeconds > 3600
  ) {
    return { ok: false, error: "Cadence must be an integer between 30 and 3600 seconds" };
  }

  const rawThresholds = isRecord(body.thresholds) ? body.thresholds : {};
  const momentum = finiteNumber(rawThresholds.momentum) ?? 1.5;
  const dispersion = finiteNumber(rawThresholds.dispersion) ?? 2;
  const volatility = finiteNumber(rawThresholds.volatility) ?? 4;
  if (momentum < 0 || momentum > 20) {
    return { ok: false, error: "Momentum threshold must be between 0 and 20" };
  }
  if (dispersion < 0 || dispersion > 20) {
    return { ok: false, error: "Dispersion threshold must be between 0 and 20" };
  }
  if (volatility < 0 || volatility > 30) {
    return { ok: false, error: "Volatility threshold must be between 0 and 30" };
  }

  if (body.notification !== undefined && body.notification !== "in-app") {
    return { ok: false, error: "Only in-app notification mode is supported" };
  }

  return {
    ok: true,
    value: {
      name,
      mission,
      symbols,
      cadenceSeconds,
      thresholds: { momentum, dispersion, volatility },
    },
  };
}
