import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath =
  process.env.AURIO_DB_PATH ?? join(process.cwd(), "data", "aurio.db");

mkdirSync(dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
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

const agentCount = db.prepare("SELECT COUNT(*) AS count FROM agents").get();
console.log(`AURIO database ready: ${dbPath}`);
console.log(`Agent rows: ${agentCount?.count ?? 0}`);
db.close();
