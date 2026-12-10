import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath =
  process.env.AURIO_DB_PATH ?? join(process.cwd(), "data", "aurio.db");
const baseUrl = process.env.AURIO_BASE_URL ?? "http://127.0.0.1:3000";
const once = process.argv.includes("--once");
const intervalArg = process.argv.find((arg) => arg.startsWith("--interval="));
const intervalMs = Math.max(
  2000,
  Number(intervalArg?.split("=")[1]) || 5000,
);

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

console.log(`AURIO worker started. DB=${dbPath} API=${baseUrl} interval=${intervalMs}ms`);
console.log(
  "This is a local demo scheduler. Keep the Next.js server running at the API URL.",
);

let running = false;

function dueAgents() {
  return db
    .prepare(
      `SELECT id, name, next_run_at FROM agents
       WHERE status = 'active' AND next_run_at IS NOT NULL AND next_run_at <= ?
       ORDER BY next_run_at ASC`,
    )
    .all(new Date().toISOString());
}

async function runDueAgents() {
  const due = dueAgents();
  if (due.length === 0) {
    console.log(`[${new Date().toISOString()}] no due agents`);
    return;
  }
  for (const agent of due) {
    console.log(
      `[${new Date().toISOString()}] triggering ${agent.name} (${agent.id}) due at ${agent.next_run_at}`,
    );
    try {
      const response = await fetch(
        `${baseUrl}/api/agents/${encodeURIComponent(agent.id)}/run`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-aurio-worker": "local-scheduler",
          },
          body: "{}",
          signal: AbortSignal.timeout(30000),
        },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        console.error(
          `[${new Date().toISOString()}] run request failed ${response.status}: ${payload?.error ?? "unknown error"}`,
        );
      } else {
        console.log(
          `[${new Date().toISOString()}] run ${payload?.run?.status ?? "unknown"} stored for ${agent.name}`,
        );
      }
    } catch (error) {
      console.error(
        `[${new Date().toISOString()}] scheduler request failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

async function tick() {
  if (running) return;
  running = true;
  try {
    await runDueAgents();
  } finally {
    running = false;
  }
}

if (once) {
  await tick();
  db.close();
  process.exit(0);
}

await tick();
const timer = setInterval(() => {
  void tick();
}, intervalMs);

function shutdown() {
  console.log("AURIO worker stopping.");
  clearInterval(timer);
  db.close();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
