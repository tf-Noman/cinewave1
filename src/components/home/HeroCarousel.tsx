"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Info,
  Play,
  Star,
} from "lucide-react";
import type { MediaSummary } from "@/lib/types";
import { cn, formatRating, formatYear, truncate } from "@/lib/utils";
import { getGenreName } from "@/lib/constants";
import { useWatchlist } from "@/hooks/useWatchlist";

interface HeroCarouselProps {
  items: MediaSummary[];
}

export function HeroCarousel({ items }: HeroCarouselProps) {
  const slides = useMemo(() => items.filter((i) => i.backdropPath).slice(0, 6), [items]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const { isInWatchlist, toggleWatchlist } = useWatchlist();

  const safeActive = slides.length > 0 && active < slides.length ? active : 0;

  const goTo = useCallback(
    (index: number) => {
      if (slides.length === 0) return;
      const next = (index + slides.length) % slides.length;
      setActive(next);
    },
    [slides.length],
  );

  const next = useCallback(() => goTo(safeActive + 1), [safeActive, goTo]);
  const prev = useCallback(() => goTo(safeActive - 1), [safeActive, goTo]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActive((a) => (a + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (slides.length === 0) {
    return null;
  }

  const current = slides[safeActive];
  const inList = isInWatchlist(current.id, current.mediaType);
  const year = formatYear(current.releaseDate);
  const rating = formatRating(current.voteAverage);
  const href = `/watch/${current.mediaType === "movie" ? "movie" : current.mediaType === "anime" ? "anime" : "tv"}/${current.id}`;
  const genres = current.genreIds
    .slice(0, 3)
    .map((id) => getGenreName(id, current.mediaType === "tv" || current.mediaType === "anime" ? "tv" : "movie"))
    .filter((g) => g !== "Unknown");

  return (
    <section
      className="relative h-[82vh] min-h-[600px] w-full overflow-hidden bg-[#09090B]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured titles"
    >
      {/* Background slides */}
      {slides.map((slide, index) => (
        <div
          key={`${slide.mediaType}-${slide.id}`}
          className={cn(
            "absolute inset-0 transition-opacity duration-700 ease-in-out",
            index === safeActive ? "opacity-100" : "opacity-0 pointer-events-none",
          )}
          aria-hidden={index !== safeActive}
        >
          {slide.backdropPath && (
            <Image
              src={`https://image.tmdb.org/t/p/original${slide.backdropPath}`}
              alt={slide.title}
              fill
              priority={index === 0}
              className="object-cover object-center"
              sizes="100vw"
            />
          )}
        </div>
      ))}

      {/* Vignette overlays */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/70 to-[#09090B]/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/20 to-[#09090B]/30" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.12),transparent_55%)]" />

      {/* Content */}
      <div className="container-shell relative z-10 flex h-full items-end pb-16 pt-28 sm:pb-20 lg:pb-24">
        <div className="max-w-2xl" key={current.id}>
          <div className="animate-fade-in space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0EA5E9]/30 bg-[#0EA5E9]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7DD3FC]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#0EA5E9] shadow-[0_0_8px_rgba(14,165,233,0.9)]" />
                Featured
              </span>
              <span className="inline-flex items-center rounded-full border border-white/[0.1] bg-white/[0.05] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[#D4D4D8]">
                {current.mediaType === "movie" ? "Movie" : current.mediaType === "anime" ? "Anime" : "Series"}
              </span>
            </div>

            <h1 className="text-balance text-4xl font-extrabold leading-[0.95] tracking-tight text-white sm:text-5xl lg:text-6xl xl:text-7xl">
              {current.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#D4D4D8]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#FBBF24] tabular-nums">
                <Star className="h-4 w-4 fill-[#FBBF24]" />
                {rating}
                <span className="ml-0.5 font-medium text-[#A1A1AA]">TMDB</span>
              </span>
              <span className="tabular-nums text-[#D4D4D8]">{year}</span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-white/[0.05] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#E4E4E7]">
                {(current.originalLanguage || "en").toUpperCase()}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-white/[0.05] px-2 py-0.5 text-[11px] font-semibold text-[#E4E4E7]">
                HD
              </span>
            </div>

            {genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-xs text-[#D4D4D8]"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}

            <p className="max-w-xl text-sm leading-relaxed text-[#D4D4D8] sm:text-base sm:leading-relaxed">
              {truncate(current.overview || "Discover this featured title on Cinewave.", 220)}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={href}
                className="group inline-flex items-center gap-2.5 rounded-xl bg-[#0EA5E9] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(14,165,233,0.35)] transition-all hover:bg-[#38BDF8] hover:shadow-[0_10px_34px_rgba(14,165,233,0.45)]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />
                </span>
                Watch Now
              </Link>
              <button
                type="button"
                onClick={() => toggleWatchlist(current)}
                className={cn(
                  "inline-flex items-center gap-2.5 rounded-xl border px-5 py-3.5 text-sm font-semibold transition-all",
                  inList
                    ? "border-[#0EA5E9]/40 bg-[#0EA5E9]/10 text-[#7DD3FC] hover:bg-[#0EA5E9]/15"
                    : "border-white/[0.14] bg-white/[0.05] text-white hover:bg-white/[0.1]",
                )}
              >
                <Bookmark className={cn("h-4 w-4", inList && "fill-current")} />
                {inList ? "In Watchlist" : "Add to Watchlist"}
              </button>
              <Link
                href={href}
                className="inline-flex items-center gap-2 rounded-xl border border-transparent px-3 py-3.5 text-sm font-medium text-[#D4D4D8] transition-colors hover:text-white"
              >
                <Info className="h-4 w-4" />
                <span className="hidden sm:inline">More info</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="container-shell pointer-events-none absolute inset-x-0 bottom-6 z-20 flex items-end justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-2">
          {slides.map((slide, index) => (
            <button
              key={`${slide.id}-${index}`}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                index === safeActive
                  ? "w-8 bg-[#0EA5E9] shadow-[0_0_10px_rgba(14,165,233,0.7)]"
                  : "w-4 bg-white/25 hover:bg-white/50",
              )}
            />
          ))}
        </div>

        <div className="pointer-events-auto hidden items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous featured title"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-black/30 text-white backdrop-blur-md transition-all hover:bg-black/50"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next featured title"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-black/30 text-white backdrop-blur-md transition-all hover:bg-black/50"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Decorative right-side thumbnail rail on large screens */}
      <div className="pointer-events-auto absolute bottom-24 right-6 z-20 hidden flex-col gap-2 xl:flex">
        {slides.map((slide, index) => (
          <button
            key={`thumb-${slide.id}`}
            type="button"
            onClick={() => goTo(index)}
            className={cn(
              "relative h-14 w-24 overflow-hidden rounded-lg border transition-all duration-300",
              index === safeActive
                ? "border-[#0EA5E9] ring-2 ring-[#0EA5E9]/30 ring-offset-2 ring-offset-[#09090B]"
                : "border-white/10 opacity-60 hover:opacity-100",
            )}
            aria-label={`Show ${slide.title}`}
          >
            {slide.backdropPath && (
              <Image
                src={`https://image.tmdb.org/t/p/w300${slide.backdropPath}`}
                alt={slide.title}
                fill
                className="object-cover"
                sizes="96px"
              />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
