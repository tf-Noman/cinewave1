"use client";

import { useCallback, useSyncExternalStore } from "react";

const PARTICIPANT_ID_KEY = "cinewave_participant_id";
const DISPLAY_NAME_KEY = "cinewave_display_name";
const IDENTITY_EVENT = "cinewave-identity-change";

let cachedParticipantId: string | null = null;
const emptySubscribe = () => () => {};

function getClientParticipantId(): string {
  if (typeof window === "undefined") return "";
  if (cachedParticipantId) return cachedParticipantId;
  try {
    let id = window.localStorage.getItem(PARTICIPANT_ID_KEY);
    if (!id) {
      id = `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      window.localStorage.setItem(PARTICIPANT_ID_KEY, id);
    }
    cachedParticipantId = id;
    return id;
  } catch {
    return "";
  }
}

function subscribeDisplayName(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === DISPLAY_NAME_KEY) onStoreChange();
  };
  const onCustom = () => onStoreChange();
  window.addEventListener("storage", onStorage);
  window.addEventListener(IDENTITY_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(IDENTITY_EVENT, onCustom);
  };
}

function getClientDisplayName(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(DISPLAY_NAME_KEY) || "";
  } catch {
    return "";
  }
}

export function useParticipantIdentity() {
  const participantId = useSyncExternalStore(
    emptySubscribe,
    getClientParticipantId,
    () => "",
  );

  const displayName = useSyncExternalStore(
    subscribeDisplayName,
    getClientDisplayName,
    () => "",
  );

  const saveDisplayName = useCallback((name: string) => {
    try {
      window.localStorage.setItem(DISPLAY_NAME_KEY, name);
      window.dispatchEvent(new Event(IDENTITY_EVENT));
    } catch {
      // ignore
    }
  }, []);

  return { participantId, displayName, saveDisplayName };
}
