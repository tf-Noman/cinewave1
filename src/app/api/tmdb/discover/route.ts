import { NextRequest, NextResponse } from "next/server";
import { discoverMedia } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const mediaType = (sp.get("mediaType") || "movie") as "movie" | "tv" | "anime";
  const page = Number(sp.get("page") || "1");
  const genre = sp.get("genre") || undefined;
  const sortBy = sp.get("sortBy") || undefined;
  const year = sp.get("year") || undefined;
  const language = sp.get("language") || undefined;
  const q = sp.get("q")?.trim() || "";

  try {
    // If there's a query, use search endpoint with filtering on the client side is limited.
    // For simplicity, when q is present we use search/multi and filter by type.
    if (q) {
      const { searchMulti } = await import("@/lib/tmdb");
      const results = await searchMulti(q, page);
      const filtered = results.filter((r) => {
        if (mediaType === "anime") return r.mediaType === "tv" || r.mediaType === "anime";
        if (mediaType === "tv") return r.mediaType === "tv" || r.mediaType === "anime";
        return r.mediaType === mediaType;
      });
      return NextResponse.json({
        page: 1,
        results: filtered,
        total_pages: 1,
        total_results: filtered.length,
      });
    }

    const data = await discoverMedia({
      mediaType,
      page: Number.isFinite(page) && page > 0 ? page : 1,
      genre,
      sortBy,
      year,
      language,
    });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Discover error:", error);
    return NextResponse.json(
      { page: 1, results: [], total_pages: 0, total_results: 0, error: "Discover failed" },
      { status: 500 },
    );
  }
}
