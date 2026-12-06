import { NextResponse } from "next/server";
import { loadSnapshot } from "@/lib/snapshot";

export async function GET() {
  try {
    const data = await loadSnapshot();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Failed to load radar snapshot", code: "SNAPSHOT_ERROR" }, { status: 500 });
  }
}
