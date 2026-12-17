"use client";

import { useMemo } from "react";
import { MediaRow } from "./MediaRow";
import { useContinueWatching } from "@/hooks/useContinueWatching";
import type { MediaSummary } from "@/lib/types";

export function ContinueWatchingRow() {
  const { items, hydrated, remove } = useContinueWatching();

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

  const progressMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of items) {
      map[`${item.mediaType}-${item.id}`] = item.progress;
    }
    return map;
  }, [items]);

  if (!hydrated) return null;
  if (mapped.length === 0) return null;

  return (
    <div id="continue-watching">
      <MediaRow
        title="Continue Watching"
        subtitle="Pick up right where you left off"
        items={mapped}
        showProgressMap={progressMap}
        onRemoveItem={(id, mediaType) => remove(id, mediaType)}
      />
    </div>
  );
}
