"use client";

import { useMemo } from "react";
import { MediaRow } from "./MediaRow";
import { useWatchlist } from "@/hooks/useWatchlist";
import type { MediaSummary } from "@/lib/types";

export function WatchlistRow() {
  const { items, hydrated } = useWatchlist();

  const mapped: MediaSummary[] = useMemo(() => {
    return items.map((i) => ({
      id: i.id,
      title: i.title,
      overview: "",
      posterPath: i.posterPath,
      backdropPath: i.backdropPath,
      mediaType: i.mediaType,
      genreIds: [],
      voteAverage: i.voteAverage,
      voteCount: 0,
      releaseDate: i.releaseDate,
      originalLanguage: "en",
      popularity: 0,
    }));
  }, [items]);

  if (!hydrated) return null;
  if (mapped.length === 0) return null;

  return (
    <MediaRow
      title="My Watchlist"
      subtitle="Your saved titles, ready when you are"
      items={mapped}
      href="/movies?view=watchlist"
    />
  );
}
