import { NextResponse } from "next/server";
import {
  getAgent,
  getLatestRun,
  pauseAgent,
  resumeAgent,
  softDeleteAgent,
} from "@/lib/agents/store";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const agent = getAgent(id);
  if (!agent || agent.status === "deleted") {
    return NextResponse.json({ error: "Agent not found" }, { status: 404, headers });
  }
  return NextResponse.json(
    { agent, latestRun: getLatestRun(id) },
    { headers },
  );
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON" },
      { status: 400, headers },
    );
  }
  const action =
    typeof body === "object" && body !== null && "action" in body
      ? (body as { action?: unknown }).action
      : undefined;
  if (action !== "pause" && action !== "resume") {
    return NextResponse.json(
      { error: 'Action must be "pause" or "resume"' },
      { status: 400, headers },
    );
  }
  const agent = action === "pause" ? pauseAgent(id) : resumeAgent(id);
  if (!agent || agent.status === "deleted") {
    return NextResponse.json({ error: "Agent not found" }, { status: 404, headers });
  }
  return NextResponse.json({ agent }, { headers });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const agent = softDeleteAgent(id);
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404, headers });
  }
  return NextResponse.json({ agent }, { headers });
}
