"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { MediaCard } from "./MediaCard";
import type { MediaSummary, TMDBListResponse } from "@/lib/types";
import { MOVIE_GENRES, TV_GENRES } from "@/lib/constants";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

interface CatalogBrowserProps {
  mediaType: "movie" | "tv" | "anime";
  initialData: TMDBListResponse<MediaSummary>;
  initialQuery?: string;
  initialGenre?: string;
  initialSort?: string;
  initialYear?: string;
  initialLanguage?: string;
}

const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Top Rated" },
  { value: "primary_release_date.desc", label: "Latest" },
  { value: "primary_release_date.asc", label: "Oldest" },
];

const TV_SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Top Rated" },
  { value: "first_air_date.desc", label: "Latest" },
  { value: "first_air_date.asc", label: "Oldest" },
];

const LANGUAGE_OPTIONS = [
  { value: "", label: "All Languages" },
  { value: "en", label: "English" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "hi", label: "Hindi" },
  { value: "it", label: "Italian" },
  { value: "pt", label: "Portuguese" },
  { value: "zh", label: "Chinese" },
  { value: "th", label: "Thai" },
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 60 }, (_, i) => String(currentYear - i));

export function CatalogBrowser({
  mediaType,
  initialData,
  initialQuery = "",
  initialGenre = "",
  initialSort = "popularity.desc",
  initialYear = "",
  initialLanguage = "",
}: CatalogBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre);
  const [sort, setSort] = useState(initialSort);
  const [year, setYear] = useState(initialYear);
  const [language, setLanguage] = useState(initialLanguage);
  const [items, setItems] = useState<MediaSummary[]>(initialData.results || []);
  const [page, setPage] = useState(initialData.page || 1);
  const [totalPages, setTotalPages] = useState(initialData.total_pages || 1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debouncedQuery = useDebounce(query, 400);
  const firstLoadRef = useRef(true);

  const genres = mediaType === "movie" ? MOVIE_GENRES : TV_GENRES;
  const sortOptions = mediaType === "movie" ? SORT_OPTIONS : TV_SORT_OPTIONS;

  // Sync URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (genre) params.set("genre", genre);
    if (sort && sort !== "popularity.desc") params.set("sort", sort);
    if (year) params.set("year", year);
    if (language) params.set("language", language);
    const qs = params.toString();
    const target = qs ? `${pathname}?${qs}` : pathname;
    // Avoid redundant replaces
    const current = searchParams.toString();
    const next = params.toString();
    if (current !== next) {
      router.replace(target, { scroll: false });
    }
  }, [debouncedQuery, genre, sort, year, language, pathname, router, searchParams]);

  const fetchData = useCallback(
    async (pageNum: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set("mediaType", mediaType);
        params.set("page", String(pageNum));
        if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
        if (genre) params.set("genre", genre);
        // Map sort for movie vs tv
        let resolvedSort = sort;
        if (mediaType !== "movie") {
          if (sort === "primary_release_date.desc") resolvedSort = "first_air_date.desc";
          if (sort === "primary_release_date.asc") resolvedSort = "first_air_date.asc";
        } else {
          if (sort === "first_air_date.desc") resolvedSort = "primary_release_date.desc";
          if (sort === "first_air_date.asc") resolvedSort = "primary_release_date.asc";
        }
        if (resolvedSort) params.set("sortBy", resolvedSort);
        if (year) params.set("year", year);
        if (language) params.set("language", language);

        const res = await fetch(`/api/tmdb/discover?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load");
        const data = (await res.json()) as TMDBListResponse<MediaSummary>;
        setItems((prev) => (append ? [...prev, ...(data.results || [])] : data.results || []));
        setPage(data.page || pageNum);
        setTotalPages(data.total_pages || 1);
      } catch (e) {
        console.error(e);
        setError("Couldn't load titles. Please try again.");
        if (!append) setItems([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedQuery, genre, sort, year, language, mediaType],
  );

  // Refetch when filters change (skip initial mount because we have server data)
  useEffect(() => {
    if (firstLoadRef.current) {
      firstLoadRef.current = false;
      // But if the user landed with params that differ from initial defaults, we should refetch
      const hasParams =
        !!initialQuery || !!initialGenre || !!initialYear || !!initialLanguage || (initialSort && initialSort !== "popularity.desc");
      if (!hasParams) return;
    }
    fetchData(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, genre, sort, year, language, mediaType]);

  const activeFilterCount = [genre, year, language, sort !== "popularity.desc" ? sort : ""].filter(Boolean).length;

  const clearFilters = () => {
    setGenre("");
    setSort("popularity.desc");
    setYear("");
    setLanguage("");
    setQuery("");
  };

  const title =
    mediaType === "movie" ? "Movies" : mediaType === "anime" ? "Anime" : "Series";
  const subtitle =
    mediaType === "movie"
      ? "Explore blockbusters, indies, and everything in between."
      : mediaType === "anime"
        ? "From timeless classics to the latest seasonal hits."
        : "Binge-worthy shows across every genre.";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0EA5E9]">
            Browse
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-[#A1A1AA]">{subtitle}</p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}...`}
              className="h-11 w-full rounded-xl border border-white/[0.1] bg-white/[0.04] py-2 pl-10 pr-10 text-sm text-white placeholder:text-[#71717A] outline-none transition-colors focus:border-[#0EA5E9]/50 focus:bg-white/[0.06]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#71717A] hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={cn(
              "inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors",
              showFilters || activeFilterCount > 0
                ? "border-[#0EA5E9]/40 bg-[#0EA5E9]/10 text-[#7DD3FC]"
                : "border-white/[0.1] bg-white/[0.04] text-[#D4D4D8] hover:bg-white/[0.08]",
            )}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0EA5E9] px-1.5 text-[10px] font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="animate-fade-in rounded-2xl border border-white/[0.08] bg-[#121216]/80 p-4 backdrop-blur-sm sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Genre</span>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#18181D] px-3 text-sm text-white outline-none focus:border-[#0EA5E9]/50"
              >
                <option value="">All Genres</option>
                {genres.map((g) => (
                  <option key={g.id} value={String(g.id)}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Year</span>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#18181D] px-3 text-sm text-white outline-none focus:border-[#0EA5E9]/50"
              >
                <option value="">All Years</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Sort by</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#18181D] px-3 text-sm text-white outline-none focus:border-[#0EA5E9]/50"
              >
                {sortOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Language / Audio</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#18181D] px-3 text-sm text-white outline-none focus:border-[#0EA5E9]/50"
              >
                {LANGUAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
            <p className="text-xs text-[#71717A]">
              {activeFilterCount > 0
                ? `${activeFilterCount} filter${activeFilterCount === 1 ? "" : "s"} active`
                : "No filters applied"}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-[#A1A1AA] underline decoration-white/20 underline-offset-2 hover:text-white"
            >
              Clear all
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#A1A1AA]">
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading titles...
            </span>
          ) : (
            <>
              Showing <span className="font-medium text-white tabular-nums">{items.length}</span>{" "}
              {items.length === 1 ? "title" : "titles"}
              {debouncedQuery.trim() && (
                <span> for <span className="text-white">&quot;{debouncedQuery.trim()}&quot;</span></span>
              )}
            </>
          )}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {!loading && items.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02] px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
            <Filter className="h-6 w-6 text-[#71717A]" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-white">No titles found</h3>
          <p className="mt-2 max-w-sm text-sm text-[#A1A1AA]">
            Try adjusting your filters or search term to find what you&apos;re looking for.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.08]"
          >
            Clear filters
          </button>
        </div>
      )}

      <div className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7",
        loading && "opacity-60"
      )}>
        {items.map((item, index) => (
          <div key={`${item.mediaType}-${item.id}-${index}`} className="flex justify-center">
            <MediaCard item={item} index={index} />
          </div>
        ))}
      </div>

      {page < totalPages && !loading && items.length > 0 && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={() => fetchData(page + 1, true)}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-white/[0.08] disabled:opacity-60"
          >
            {loadingMore ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : (
              <>Load more</>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
