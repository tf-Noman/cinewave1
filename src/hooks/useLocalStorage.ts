"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

const LOCAL_STORAGE_EVENT = "cinewave-local-storage";
const snapshotCache = new Map<string, { raw: string | null; parsed: unknown }>();

const emptySubscribe = () => () => {};

function subscribeToKey(key: string, onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === key) {
      onStoreChange();
    }
  };
  const onLocal = (e: Event) => {
    const custom = e as CustomEvent<string>;
    if (!custom.detail || custom.detail === key) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCAL_STORAGE_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_STORAGE_EVENT, onLocal);
  };
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [stableInitial] = useState<T>(() => initialValue);

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const subscribe = useCallback(
    (onStoreChange: () => void) => subscribeToKey(key, onStoreChange),
    [key],
  );

  const getSnapshot = useCallback((): T => {
    if (typeof window === "undefined") return stableInitial;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return stableInitial;
      const cached = snapshotCache.get(key);
      if (cached && cached.raw === raw) {
        return cached.parsed as T;
      }
      const parsed = JSON.parse(raw) as T;
      snapshotCache.set(key, { raw, parsed });
      return parsed;
    } catch {
      return stableInitial;
    }
  }, [key, stableInitial]);

  const getServerSnapshot = useCallback((): T => stableInitial, [stableInitial]);

  const storedValue = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      const prev = getSnapshot();
      const next = value instanceof Function ? value(prev) : value;
      try {
        const raw = JSON.stringify(next);
        snapshotCache.set(key, { raw, parsed: next });
        window.localStorage.setItem(key, raw);
        window.dispatchEvent(new CustomEvent(LOCAL_STORAGE_EVENT, { detail: key }));
      } catch {
        // ignore
      }
    },
    [key, getSnapshot],
  );

  return [storedValue, setValue, hydrated] as const;
}
