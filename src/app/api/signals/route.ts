import { NextResponse } from "next/server";
import { getSignalsSnapshot } from "@/lib/specimen-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getSignalsSnapshot();
  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
