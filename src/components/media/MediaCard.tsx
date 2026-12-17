"use client";

import Image from "next/image";
import Link from "next/link";
import { Bookmark, Play, Star } from "lucide-react";
import { cn, formatRating, formatYear } from "@/lib/utils";
import type { MediaSummary } from "@/lib/types";
import { useWatchlist } from "@/hooks/useWatchlist";

interface MediaCardProps {
  item: MediaSummary;
  index?: number;
  size?: "default" | "large";
  showProgress?: number;
  onRemove?: () => void;
}

export function MediaCard({
  item,
  index = 0,
  size = "default",
  showProgress,
  onRemove,
}: MediaCardProps) {
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const inList = isInWatchlist(item.id, item.mediaType);

  const href = `/watch/${item.mediaType === "movie" ? "movie" : item.mediaType === "anime" ? "anime" : "tv"}/${item.id}`;
  const year = formatYear(item.releaseDate);
  const rating = formatRating(item.voteAverage);
  const lang = (item.originalLanguage || "en").toUpperCase();
  const typeLabel =
    item.mediaType === "movie" ? "Movie" : item.mediaType === "anime" ? "Anime" : "Series";

  return (
    <div
      className={cn(
        "group relative flex-shrink-0",
        size === "large" ? "w-[180px] sm:w-[210px] lg:w-[240px]" : "w-[150px] sm:w-[170px] lg:w-[190px]",
      )}
      style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
    >
      <Link
        href={href}
        className="relative block overflow-hidden rounded-2xl border border-white/[0.06] bg-[#18181D] shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-all duration-300 group-hover:scale-[1.03] group-hover:border-white/[0.16] group-hover:shadow-[0_16px_40px_rgba(0,0,0,0.45)]"
        aria-label={`Open ${item.title}`}
      >
        <div className="relative aspect-[2/3] w-full overflow-hidden">
          {item.posterPath ? (
            <Image
              src={`https://image.tmdb.org/t/p/w500${item.posterPath}`}
              alt={item.title}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              sizes={size === "large" ? "(max-width: 640px) 180px, (max-width: 1024px) 210px, 240px" : "(max-width: 640px) 150px, (max-width: 1024px) 170px, 190px"}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1f1f25] to-[#141418] p-4 text-center">
              <span className="text-sm font-medium text-[#71717A]">{item.title}</span>
            </div>
          )}

          {/* Gradient overlay */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/10 to-transparent opacity-80" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          {/* Top badges */}
          <div className="absolute left-2.5 top-2.5 z-10 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md tabular-nums">
              <Star className="h-3 w-3 fill-[#FBBF24] text-[#FBBF24]" />
              {rating}
            </span>
          </div>

          <div className="absolute right-2.5 top-2.5 z-10">
            <span className="inline-flex items-center rounded-md bg-black/55 px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#E4E4E7] backdrop-blur-md">
              {lang}
            </span>
          </div>

          {/* Hover actions */}
          <div className="absolute inset-x-0 bottom-0 z-10 translate-y-2 p-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0EA5E9] text-white shadow-[0_4px_14px_rgba(14,165,233,0.45)] transition-transform duration-200 hover:scale-105">
                <Play className="ml-0.5 h-4 w-4 fill-white" />
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleWatchlist(item);
                }}
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 hover:scale-105",
                  inList
                    ? "border-[#0EA5E9]/50 bg-[#0EA5E9]/20 text-[#38BDF8]"
                    : "border-white/20 bg-black/35 text-white hover:bg-black/55",
                )}
                aria-label={inList ? `Remove ${item.title} from watchlist` : `Add ${item.title} to watchlist`}
              >
                <Bookmark className={cn("h-4 w-4", inList && "fill-current")} />
              </button>
              {onRemove && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onRemove();
                  }}
                  className="ml-auto inline-flex h-9 items-center justify-center rounded-full border border-white/15 bg-black/35 px-3 text-[11px] font-medium text-white backdrop-blur-md hover:bg-black/55"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Progress bar */}
          {typeof showProgress === "number" && showProgress > 0 && (
            <div className="absolute bottom-0 left-0 right-0 z-10 h-1 bg-white/10">
              <div
                className="h-full bg-[#0EA5E9]"
                style={{ width: `${Math.min(100, Math.max(0, showProgress))}%` }}
              />
            </div>
          )}
        </div>
      </Link>

      <div className="mt-2.5 px-0.5">
        <div className="flex items-center gap-2 text-[11px] text-[#A1A1AA]">
          <span className="tabular-nums">{year}</span>
          <span className="h-1 w-1 rounded-full bg-[#52525B]" />
          <span className="truncate">{typeLabel}</span>
        </div>
        <Link
          href={href}
          className="mt-1 block truncate text-sm font-semibold text-[#F4F4F5] transition-colors group-hover:text-white"
          title={item.title}
        >
          {item.title}
        </Link>
      </div>
    </div>
  );
}
