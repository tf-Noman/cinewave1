"use client";

import { useCallback } from "react";
import { useLocalStorage } from "./useLocalStorage";
import type { ContinueWatchingItem, MediaType } from "@/lib/types";

const KEY = "cinewave_continue_watching";

interface UpsertInput {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  releaseDate: string | null;
  progress?: number;
  seasonNumber?: number;
  episodeNumber?: number;
}

export function useContinueWatching() {
  const [items, setItems, hydrated] = useLocalStorage<ContinueWatchingItem[]>(
    KEY,
    [],
  );

  const upsert = useCallback(
    (input: UpsertInput) => {
      setItems((prev) => {
        const existing = prev.find(
          (i) => i.id === input.id && i.mediaType === input.mediaType,
        );
        const nextItem: ContinueWatchingItem = {
          id: input.id,
          mediaType: input.mediaType,
          title: input.title,
          posterPath: input.posterPath,
          backdropPath: input.backdropPath,
          voteAverage: input.voteAverage,
          releaseDate: input.releaseDate,
          progress: Math.min(100, Math.max(0, input.progress ?? existing?.progress ?? 5)),
          seasonNumber: input.seasonNumber ?? existing?.seasonNumber,
          episodeNumber: input.episodeNumber ?? existing?.episodeNumber,
          updatedAt: Date.now(),
        };
        const filtered = prev.filter(
          (i) => !(i.id === input.id && i.mediaType === input.mediaType),
        );
        return [nextItem, ...filtered].slice(0, 24);
      });
    },
    [setItems],
  );

  const remove = useCallback(
    (id: number, mediaType: MediaType) => {
      setItems((prev) =>
        prev.filter((i) => !(i.id === id && i.mediaType === mediaType)),
      );
    },
    [setItems],
  );

  const clear = useCallback(() => setItems([]), [setItems]);

  return { items, hydrated, upsert, remove, clear };
}
