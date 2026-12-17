import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/media/CatalogBrowser";
import { discoverMedia, searchMulti } from "@/lib/tmdb";
import type { TMDBListResponse, MediaSummary } from "@/lib/types";

export const metadata: Metadata = {
  title: "Movies",
  description: "Browse and discover movies on Cinewave.",
};

export const revalidate = 1800;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function getParam(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  if (Array.isArray(v)) return v[0] || "";
  return v || "";
}

export default async function MoviesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const q = getParam(sp, "q").trim();
  const genre = getParam(sp, "genre");
  const sort = getParam(sp, "sort") || "popularity.desc";
  const year = getParam(sp, "year");
  const language = getParam(sp, "language");
  const view = getParam(sp, "view");

  let initialData: TMDBListResponse<MediaSummary> = {
    page: 1,
    results: [],
    total_pages: 0,
    total_results: 0,
  };

  try {
    if (q) {
      const results = await searchMulti(q, 1);
      const filtered = results.filter((r) => r.mediaType === "movie");
      initialData = { page: 1, results: filtered, total_pages: 1, total_results: filtered.length };
    } else {
      initialData = await discoverMedia({
        mediaType: "movie",
        page: 1,
        genre: genre || undefined,
        sortBy: sort || undefined,
        year: year || undefined,
        language: language || undefined,
      });
    }
  } catch (error) {
    console.error("Movies page fetch failed:", error);
  }

  return (
    <main className="container-shell pt-28 pb-16 sm:pt-32 sm:pb-20">
      {view === "watchlist" && (
        <div className="mb-6 rounded-2xl border border-[#0EA5E9]/20 bg-[#0EA5E9]/5 px-4 py-3 text-sm text-[#BAE6FD]">
          Tip: Your watchlist is saved on this device. You can also find it on the home page.
        </div>
      )}
      <Suspense fallback={<div className="py-20 text-center text-[#A1A1AA]">Loading catalog...</div>}>
        <CatalogBrowser
          mediaType="movie"
          initialData={initialData}
          initialQuery={q}
          initialGenre={genre}
          initialSort={sort}
          initialYear={year}
          initialLanguage={language}
        />
      </Suspense>
    </main>
  );
}
