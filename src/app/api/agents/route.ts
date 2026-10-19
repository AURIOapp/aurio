import { NextResponse } from "next/server";
import { createAgent, listAgents } from "@/lib/agents/store";
import { executeAgentRun } from "@/lib/agents/runner";
import { validateAgentInput } from "@/lib/agents/validation";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  return NextResponse.json({ agents: listAgents() }, { headers });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON" },
      { status: 400, headers },
    );
  }

  const parsed = validateAgentInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers });
  }

  const agent = createAgent(parsed.value);
  const initial = await executeAgentRun(agent.id);
  return NextResponse.json(
    { agent: initial.agent, run: initial.run },
    { status: 201, headers },
  );
}
