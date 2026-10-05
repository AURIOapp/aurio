import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import type {
  Agent,
  AgentRun,
  AgentStatus,
  AgentSymbol,
  AgentThresholds,
  Finding,
  RunIndicators,
  RunMarketSnapshot,
} from "./types";

const DB_PATH =
  process.env.AURIO_DB_PATH ?? join(process.cwd(), "data", "aurio.db");

type AgentRow = {
  id: string;
  name: string;
  type: string;
  mission: string;
  symbols_json: string;
  cadence_seconds: number;
  thresholds_json: string;
  notification: string;
  status: string;
  created_at: string;
  updated_at: string;
  last_run_at: string | null;
  next_run_at: string | null;
  last_error: string | null;
};

type RunRow = {
  id: string;
  agent_id: string;
  started_at: string;
  finished_at: string | null;
  status: string;
  provider: string;
  source_timestamp: string | null;
  market_snapshot_json: string | null;
  indicators_json: string | null;
  findings_json: string | null;
  error: string | null;
};

function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function rowToAgent(row: AgentRow): Agent {
  return {
    id: row.id,
    name: row.name,
    type: "alpha-market-analyst",
    mission: row.mission,
    symbols: parseJson<AgentSymbol[]>(row.symbols_json, ["BTC"]),
    cadenceSeconds: row.cadence_seconds,
    thresholds: parseJson<AgentThresholds>(row.thresholds_json, {
      momentum: 1.5,
      dispersion: 2,
      volatility: 4,
    }),
    notification: "in-app",
    status: row.status as AgentStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastRunAt: row.last_run_at,
    nextRunAt: row.next_run_at,
    lastError: row.last_error,
  };
}

function rowToRun(row: RunRow): AgentRun {
  return {
    id: row.id,
    agentId: row.agent_id,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    status: row.status as AgentRun["status"],
    provider: row.provider,
    sourceTimestamp: row.source_timestamp,
    marketSnapshot: parseJson<RunMarketSnapshot | null>(
      row.market_snapshot_json,
      null,
    ),
    indicators: parseJson<RunIndicators | null>(row.indicators_json, null),
    findings: parseJson<Finding[]>(row.findings_json, []),
    error: row.error,
  };
}

const globalForDb = globalThis as typeof globalThis & {
  __AURIO_AGENT_DB__?: DatabaseSync;
};

function getDb(): DatabaseSync {
  if (globalForDb.__AURIO_AGENT_DB__) return globalForDb.__AURIO_AGENT_DB__;
  mkdirSync(dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      mission TEXT NOT NULL DEFAULT '',
      symbols_json TEXT NOT NULL,
      cadence_seconds INTEGER NOT NULL,
      thresholds_json TEXT NOT NULL,
      notification TEXT NOT NULL DEFAULT 'in-app',
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_run_at TEXT,
      next_run_at TEXT,
      last_error TEXT
    );
    CREATE TABLE IF NOT EXISTS agent_runs (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      status TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT '',
      source_timestamp TEXT,
      market_snapshot_json TEXT,
      indicators_json TEXT,
      findings_json TEXT,
      error TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_agent_runs_agent ON agent_runs (agent_id, started_at DESC);
    CREATE INDEX IF NOT EXISTS idx_agents_due ON agents (status, next_run_at);
  `);
  globalForDb.__AURIO_AGENT_DB__ = db;
  return db;
}

export function getDbPath() {
  return DB_PATH;
}

export function listAgents(): Agent[] {
  const rows = getDb()
    .prepare(
      "SELECT * FROM agents WHERE status != 'deleted' ORDER BY created_at DESC",
    )
    .all() as unknown as AgentRow[];
  return rows.map(rowToAgent);
}

export function getAgent(id: string): Agent | null {
  const row = getDb()
    .prepare("SELECT * FROM agents WHERE id = ?")
    .get(id) as unknown as AgentRow | undefined;
  return row ? rowToAgent(row) : null;
}

export function createAgent(input: {
  name: string;
  mission: string;
  symbols: AgentSymbol[];
  cadenceSeconds: number;
  thresholds: AgentThresholds;
}): Agent {
  const id = randomUUID();
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO agents
       (id, name, type, mission, symbols_json, cadence_seconds, thresholds_json,
        notification, status, created_at, updated_at, last_run_at, next_run_at, last_error)
       VALUES (?, ?, 'alpha-market-analyst', ?, ?, ?, ?, 'in-app', 'active', ?, ?, NULL, NULL, NULL)`,
    )
    .run(
      id,
      input.name,
      input.mission,
      JSON.stringify(input.symbols),
      input.cadenceSeconds,
      JSON.stringify(input.thresholds),
      now,
      now,
    );
  const agent = getAgent(id);
  if (!agent) throw new Error("Agent insert failed");
  return agent;
}

export function pauseAgent(id: string): Agent | null {
  getDb()
    .prepare(
      "UPDATE agents SET status = 'paused', next_run_at = NULL, updated_at = ? WHERE id = ? AND status != 'deleted'",
    )
    .run(new Date().toISOString(), id);
  return getAgent(id);
}

export function resumeAgent(id: string): Agent | null {
  const agent = getAgent(id);
  if (!agent || agent.status === "deleted") return null;
  const now = Date.now();
  getDb()
    .prepare(
      "UPDATE agents SET status = 'active', next_run_at = ?, last_error = NULL, updated_at = ? WHERE id = ?",
    )
    .run(
      new Date(now + agent.cadenceSeconds * 1000).toISOString(),
      new Date(now).toISOString(),
      id,
    );
  return getAgent(id);
}

export function softDeleteAgent(id: string): Agent | null {
  getDb()
    .prepare(
      "UPDATE agents SET status = 'deleted', next_run_at = NULL, updated_at = ? WHERE id = ?",
    )
    .run(new Date().toISOString(), id);
  return getAgent(id);
}

export function updateAgentAfterRun(
  id: string,
  input: {
    status: AgentStatus;
    lastRunAt: string;
    nextRunAt: string | null;
    lastError: string | null;
  },
) {
  getDb()
    .prepare(
      `UPDATE agents
       SET status = ?, last_run_at = ?, next_run_at = ?, last_error = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(
      input.status,
      input.lastRunAt,
      input.nextRunAt,
      input.lastError,
      new Date().toISOString(),
      id,
    );
}

export function startRun(agentId: string): AgentRun {
  const id = randomUUID();
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO agent_runs
       (id, agent_id, started_at, finished_at, status, provider, source_timestamp,
        market_snapshot_json, indicators_json, findings_json, error)
       VALUES (?, ?, ?, NULL, 'running', '', NULL, NULL, NULL, '[]', NULL)`,
    )
    .run(id, agentId, now);
  return {
    id,
    agentId,
    startedAt: now,
    finishedAt: null,
    status: "running",
    provider: "",
    sourceTimestamp: null,
    marketSnapshot: null,
    indicators: null,
    findings: [],
    error: null,
  };
}

export function finishRun(
  runId: string,
  input: {
    status: "success" | "error";
    provider: string;
    sourceTimestamp: string | null;
    marketSnapshot: RunMarketSnapshot | null;
    indicators: RunIndicators | null;
    findings: Finding[];
    error: string | null;
  },
): AgentRun {
  const finishedAt = new Date().toISOString();
  getDb()
    .prepare(
      `UPDATE agent_runs
       SET finished_at = ?, status = ?, provider = ?, source_timestamp = ?,
           market_snapshot_json = ?, indicators_json = ?, findings_json = ?, error = ?
       WHERE id = ?`,
    )
    .run(
      finishedAt,
      input.status,
      input.provider,
      input.sourceTimestamp,
      input.marketSnapshot ? JSON.stringify(input.marketSnapshot) : null,
      input.indicators ? JSON.stringify(input.indicators) : null,
      JSON.stringify(input.findings),
      input.error,
      runId,
    );
  const run = getRun(runId);
  if (!run) throw new Error("Run update failed");
  return run;
}

export function getRun(id: string): AgentRun | null {
  const row = getDb()
    .prepare("SELECT * FROM agent_runs WHERE id = ?")
    .get(id) as unknown as RunRow | undefined;
  return row ? rowToRun(row) : null;
}

export function getLatestRun(agentId: string): AgentRun | null {
  const row = getDb()
    .prepare(
      "SELECT * FROM agent_runs WHERE agent_id = ? ORDER BY started_at DESC LIMIT 1",
    )
    .get(agentId) as unknown as RunRow | undefined;
  return row ? rowToRun(row) : null;
}

export function getLatestSuccessfulRun(agentId: string): AgentRun | null {
  const row = getDb()
    .prepare(
      "SELECT * FROM agent_runs WHERE agent_id = ? AND status = 'success' ORDER BY started_at DESC LIMIT 1",
    )
    .get(agentId) as unknown as RunRow | undefined;
  return row ? rowToRun(row) : null;
}

export function listRuns(agentId: string, limit = 20, offset = 0): AgentRun[] {
  const rows = getDb()
    .prepare(
      "SELECT * FROM agent_runs WHERE agent_id = ? ORDER BY started_at DESC LIMIT ? OFFSET ?",
    )
    .all(agentId, limit, offset) as unknown as RunRow[];
  return rows.map(rowToRun);
}

export function hasRunningRun(agentId: string): boolean {
  const row = getDb()
    .prepare(
      "SELECT id FROM agent_runs WHERE agent_id = ? AND status = 'running' LIMIT 1",
    )
    .get(agentId) as unknown as { id: string } | undefined;
  return Boolean(row);
}

export function findDueAgents(now = new Date()): Agent[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM agents
       WHERE status = 'active' AND next_run_at IS NOT NULL AND next_run_at <= ?
       ORDER BY next_run_at ASC`,
    )
    .all(now.toISOString()) as unknown as AgentRow[];
  return rows.map(rowToAgent);
}
