import { NextResponse } from "next/server";
import { getSpecimenSnapshot } from "@/lib/specimen-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getSpecimenSnapshot();
  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
