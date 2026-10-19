import { NextResponse } from "next/server";
import { AgentError, executeAgentRun } from "@/lib/agents/runner";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const { id } = await params;
  try {
    const result = await executeAgentRun(id);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    if (error instanceof AgentError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { error: "Agent run failed unexpectedly" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
