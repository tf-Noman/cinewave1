import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/media/CatalogBrowser";
import { discoverMedia, searchMulti } from "@/lib/tmdb";
import type { TMDBListResponse, MediaSummary } from "@/lib/types";

export const metadata: Metadata = {
  title: "Series",
  description: "Browse and discover TV series on Cinewave.",
};

export const revalidate = 1800;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function getParam(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  if (Array.isArray(v)) return v[0] || "";
  return v || "";
}

export default async function SeriesPage({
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

  let initialData: TMDBListResponse<MediaSummary> = {
    page: 1,
    results: [],
    total_pages: 0,
    total_results: 0,
  };

  try {
    if (q) {
      const results = await searchMulti(q, 1);
      const filtered = results.filter((r) => r.mediaType === "tv" || r.mediaType === "anime");
      initialData = { page: 1, results: filtered, total_pages: 1, total_results: filtered.length };
    } else {
      initialData = await discoverMedia({
        mediaType: "tv",
        page: 1,
        genre: genre || undefined,
        sortBy: sort || undefined,
        year: year || undefined,
        language: language || undefined,
      });
    }
  } catch (error) {
    console.error("Series page fetch failed:", error);
  }

  return (
    <main className="container-shell pt-28 pb-16 sm:pt-32 sm:pb-20">
      <Suspense fallback={<div className="py-20 text-center text-[#A1A1AA]">Loading catalog...</div>}>
        <CatalogBrowser
          mediaType="tv"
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
