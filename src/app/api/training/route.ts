import { NextResponse } from "next/server";
import { getSignalsSnapshot } from "@/lib/specimen-engine";

export const dynamic = "force-dynamic";

// Kept as an alias of `/api/signals`; returns deterministic market-signal
// calculations, not fabricated model-training metrics.
export async function GET() {
  const snapshot = await getSignalsSnapshot();
  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
