"use client";

import { useCallback } from "react";
import { useLocalStorage } from "./useLocalStorage";
import type { MediaSummary, MediaType, WatchlistItem } from "@/lib/types";

const KEY = "cinewave_watchlist";

export function useWatchlist() {
  const [items, setItems, hydrated] = useLocalStorage<WatchlistItem[]>(KEY, []);

  const isInWatchlist = useCallback(
    (id: number, mediaType: MediaType) => {
      return items.some((i) => i.id === id && i.mediaType === mediaType);
    },
    [items],
  );

  const toggleWatchlist = useCallback(
    (media: MediaSummary | WatchlistItem) => {
      setItems((prev) => {
        const exists = prev.some(
          (i) => i.id === media.id && i.mediaType === media.mediaType,
        );
        if (exists) {
          return prev.filter(
            (i) => !(i.id === media.id && i.mediaType === media.mediaType),
          );
        }
        const next: WatchlistItem = {
          id: media.id,
          mediaType: media.mediaType,
          title: media.title,
          posterPath: media.posterPath,
          backdropPath: media.backdropPath,
          voteAverage: media.voteAverage,
          releaseDate: media.releaseDate,
          addedAt: Date.now(),
        };
        return [next, ...prev].slice(0, 100);
      });
    },
    [setItems],
  );

  const removeFromWatchlist = useCallback(
    (id: number, mediaType: MediaType) => {
      setItems((prev) =>
        prev.filter((i) => !(i.id === id && i.mediaType === mediaType)),
      );
    },
    [setItems],
  );

  return { items, hydrated, isInWatchlist, toggleWatchlist, removeFromWatchlist };
}
