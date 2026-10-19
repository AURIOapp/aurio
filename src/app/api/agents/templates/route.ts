import { NextResponse } from "next/server";
import { AGENT_TEMPLATES } from "@/lib/agents/templates";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { templates: AGENT_TEMPLATES },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
