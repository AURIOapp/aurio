import { NextResponse } from "next/server";
import { listRuns } from "@/lib/agents/store";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const limit = Math.min(
    100,
    Math.max(1, Number(searchParams.get("limit") ?? 20) || 20),
  );
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);
  const runs = listRuns(id, limit, offset);
  return NextResponse.json(
    { runs },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
