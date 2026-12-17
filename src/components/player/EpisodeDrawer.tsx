"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Calendar, Clock, Play, Search, ChevronDown, Loader2 } from "lucide-react";
import type { Episode, Season } from "@/lib/types";
import { cn, formatRuntime } from "@/lib/utils";

interface EpisodeDrawerProps {
  seasons: Season[];
  selectedSeason: number;
  selectedEpisode: number;
  episodes: Episode[];
  loading?: boolean;
  onSeasonChange: (seasonNumber: number) => void;
  onEpisodeSelect: (episodeNumber: number) => void;
}

export function EpisodeDrawer({
  seasons,
  selectedSeason,
  selectedEpisode,
  episodes,
  loading = false,
  onSeasonChange,
  onEpisodeSelect,
}: EpisodeDrawerProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return episodes;
    return episodes.filter((ep) => {
      const hay = `${ep.episodeNumber} ${ep.name} ${ep.overview}`.toLowerCase();
      return hay.includes(q);
    });
  }, [episodes, query]);

  const availableSeasons = useMemo(
    () => seasons.filter((s) => s.seasonNumber >= 0),
    [seasons],
  );

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-4 backdrop-blur-sm sm:p-5">
      <div className="flex flex-col gap-4 border-b border-white/[0.06] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#71717A]">
            Episodes
          </p>
          <h3 className="mt-1 text-lg font-semibold text-white">
            Season {selectedSeason}
          </h3>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            {episodes.length} episode{episodes.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <label className="sr-only" htmlFor="season-select">Select season</label>
            <select
              id="season-select"
              value={selectedSeason}
              onChange={(e) => onSeasonChange(Number(e.target.value))}
              className="h-10 w-full appearance-none rounded-xl border border-white/[0.1] bg-[#18181D] py-2 pl-3 pr-9 text-sm text-white outline-none focus:border-[#0EA5E9]/50 sm:w-44"
            >
              {availableSeasons.map((s) => (
                <option key={s.id} value={s.seasonNumber}>
                  {s.name || `Season ${s.seasonNumber}`}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search episodes..."
              className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#18181D] py-2 pl-9 pr-3 text-sm text-white placeholder:text-[#71717A] outline-none focus:border-[#0EA5E9]/50 sm:w-56"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-[#A1A1AA]">
          <Loader2 className="h-5 w-5 animate-spin text-[#0EA5E9]" />
          Loading episodes...
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((ep) => {
            const active = ep.episodeNumber === selectedEpisode;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => onEpisodeSelect(ep.episodeNumber)}
                className={cn(
                  "group flex w-full gap-3 rounded-xl border p-2 text-left transition-all",
                  active
                    ? "border-[#0EA5E9]/40 bg-[#0EA5E9]/[0.07] shadow-[0_0_0_1px_rgba(14,165,233,0.15)]"
                    : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.14] hover:bg-white/[0.04]",
                )}
              >
                <div className="relative h-20 w-32 flex-shrink-0 overflow-hidden rounded-lg bg-[#1a1a1f]">
                  {ep.stillPath ? (
                    <Image
                      src={`https://image.tmdb.org/t/p/w300${ep.stillPath}`}
                      alt={ep.name}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      sizes="128px"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1f1f25] to-[#141418] text-[#52525B]">
                      <Play className="h-5 w-5" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-1.5 left-1.5 inline-flex items-center rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                    EP {ep.episodeNumber}
                  </div>
                  {active && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0EA5E9] text-white shadow-lg">
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />
                      </span>
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 py-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className={cn("truncate text-sm font-semibold", active ? "text-[#7DD3FC]" : "text-white")}>
                      {ep.episodeNumber}. {ep.name}
                    </p>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#A1A1AA]">
                    {ep.runtime ? (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatRuntime(ep.runtime)}
                      </span>
                    ) : null}
                    {ep.airDate && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3 w-3" />
                        {ep.airDate.slice(0, 4)}
                      </span>
                    )}
                  </div>
                  {ep.overview && (
                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#71717A]">
                      {ep.overview}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="py-10 text-center text-sm text-[#A1A1AA]">
          No episodes match &quot;{query}&quot;.
        </div>
      )}
    </div>
  );
}
