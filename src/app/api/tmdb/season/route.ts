import { NextRequest, NextResponse } from "next/server";
import { getSeasonDetails } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const tvId = Number(sp.get("tvId"));
  const season = Number(sp.get("season"));

  if (!Number.isFinite(tvId) || !Number.isFinite(season)) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  try {
    const data = await getSeasonDetails(tvId, season);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Season fetch error:", error);
    return NextResponse.json({ error: "Failed to load season" }, { status: 500 });
  }
}
