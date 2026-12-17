"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Copy,
  Film,
  Globe,
  Link2,
  Loader2,
  Lock,
  Play,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { cn, formatYear } from "@/lib/utils";
import { pickAvatarColor } from "@/lib/constants";
import type { MediaSummary } from "@/lib/types";
import { useDebounce } from "@/hooks/useDebounce";
import { useParticipantIdentity } from "@/hooks/useParticipantIdentity";

interface RoomListItem {
  id: string;
  name: string;
  hostName: string;
  mediaType: string;
  mediaId: number;
  mediaTitle: string;
  posterPath: string | null;
  backdropPath: string | null;
  isPlaying: boolean;
  isPublic: boolean;
  createdAt: string;
  participantCount: number;
}

export function WatchPartyLobby() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { participantId, displayName: storedName, saveDisplayName } = useParticipantIdentity();
  const [hostNameDraft, setHostNameDraft] = useState<string | null>(null);
  const hostName = hostNameDraft ?? storedName;
  const setHostName = (val: string) => setHostNameDraft(val);

  // Prefill from URL params (coming from watch page)
  const prefillMediaType = searchParams.get("mediaType");
  const prefillMediaId = searchParams.get("mediaId");
  const prefillTitle = searchParams.get("title");
  const prefillPoster = searchParams.get("posterPath");
  const prefillBackdrop = searchParams.get("backdropPath");
  const prefillSeason = searchParams.get("season");
  const prefillEpisode = searchParams.get("episode");

  const [roomName, setRoomName] = useState(() =>
    prefillMediaId && prefillTitle && prefillMediaType ? `${prefillTitle} Watch Party` : "",
  );
  const [isPublic, setIsPublic] = useState(true);
  const [joinCode, setJoinCode] = useState("");
  const [rooms, setRooms] = useState<RoomListItem[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Media selection
  const [mediaQuery, setMediaQuery] = useState("");
  const [mediaResults, setMediaResults] = useState<MediaSummary[]>([]);
  const [searchingMedia, setSearchingMedia] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<MediaSummary | null>(() => {
    if (prefillMediaId && prefillTitle && prefillMediaType) {
      const mt = prefillMediaType === "movie" ? "movie" : prefillMediaType === "anime" ? "anime" : "tv";
      return {
        id: Number(prefillMediaId),
        title: prefillTitle,
        overview: "",
        posterPath: prefillPoster,
        backdropPath: prefillBackdrop,
        mediaType: mt,
        genreIds: [],
        voteAverage: 0,
        voteCount: 0,
        releaseDate: null,
        originalLanguage: "en",
        popularity: 0,
      };
    }
    return null;
  });
  const debouncedMediaQuery = useDebounce(mediaQuery, 350);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch("/api/watch-party/rooms", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load rooms");
      const data = (await res.json()) as { rooms: RoomListItem[] };
      setRooms(data.rooms || []);
    } catch {
      // ignore
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/watch-party/rooms", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load rooms");
        const data = (await res.json()) as { rooms: RoomListItem[] };
        if (!cancelled) setRooms(data.rooms || []);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoadingRooms(false);
      }
    }
    void load();
    const t = window.setInterval(() => {
      void load();
    }, 10000);
    return () => {
      cancelled = true;
      window.clearInterval(t);
    };
  }, []);

  // Search media
  useEffect(() => {
    let cancelled = false;
    async function run() {
      const q = debouncedMediaQuery.trim();
      if (!q) {
        setMediaResults([]);
        return;
      }
      setSearchingMedia(true);
      try {
        const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error("search failed");
        const data = (await res.json()) as { results: MediaSummary[] };
        if (!cancelled) setMediaResults(data.results || []);
      } catch {
        if (!cancelled) setMediaResults([]);
      } finally {
        if (!cancelled) setSearchingMedia(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [debouncedMediaQuery]);

  const canCreate = hostName.trim().length >= 2 && selectedMedia && participantId;

  const handleCreate = async () => {
    if (!canCreate || !selectedMedia) return;
    setCreating(true);
    setError(null);
    try {
      saveDisplayName(hostName.trim());
      const res = await fetch("/api/watch-party/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: roomName.trim() || `${selectedMedia.title} Watch Party`,
          hostName: hostName.trim(),
          hostId: participantId,
          mediaType: selectedMedia.mediaType,
          mediaId: selectedMedia.id,
          mediaTitle: selectedMedia.title,
          posterPath: selectedMedia.posterPath,
          backdropPath: selectedMedia.backdropPath,
          seasonNumber: prefillSeason ? Number(prefillSeason) : null,
          episodeNumber: prefillEpisode ? Number(prefillEpisode) : null,
          isPublic,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create room");
      router.push(`/watch_party/${data.room.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = () => {
    const raw = joinCode.trim();
    if (!raw) return;
    // Accept full URL or just ID
    const match = raw.match(/([a-f0-9-]{36})/i);
    const id = match ? match[1] : raw;
    router.push(`/watch_party/${id}`);
  };

  const avatarColor = useMemo(() => pickAvatarColor(participantId || "guest"), [participantId]);

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#121216] via-[#14141a] to-[#0f1016] p-6 sm:p-8 lg:p-10">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#0EA5E9]/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-[#8B5CF6]/10 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#0EA5E9]/30 bg-[#0EA5E9]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7DD3FC]">
              <Sparkles className="h-3.5 w-3.5" />
              Watch Party
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Watch together,{" "}
              <span className="text-[#0EA5E9]">in sync</span>.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
              Create a room, pick a title, and invite your friends. Playback stays in sync,
              and the chat keeps the vibes going.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-[#D4D4D8]">
              <span className="inline-flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-[#0EA5E9]"><Users className="h-4 w-4" /></span>
                Real-time sync
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-[#0EA5E9]"><Globe className="h-4 w-4" /></span>
                Public & private rooms
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-[#0EA5E9]"><Play className="h-4 w-4" /></span>
                Synced playback
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-black/20 p-4 backdrop-blur-sm">
            <p className="text-sm font-semibold text-white">Join with a code or link</p>
            <p className="mt-1 text-xs text-[#A1A1AA]">Paste an invite link or room code to jump in.</p>
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Paste room link or code..."
                className="h-11 w-full rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 text-sm text-white placeholder:text-[#71717A] outline-none focus:border-[#0EA5E9]/50"
              />
              <button
                type="button"
                onClick={handleJoinByCode}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/[0.08] px-4 text-sm font-semibold text-white transition-colors hover:bg-white/[0.14]"
              >
                Join
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Create room */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0EA5E9]/15 text-[#0EA5E9]">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Create a room</h2>
              <p className="text-sm text-[#A1A1AA]">Pick a title and start watching together.</p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Your name</span>
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                    style={{ backgroundColor: avatarColor }}
                  >
                    {(hostName.trim() || "G").slice(0, 1).toUpperCase()}
                  </span>
                  <input
                    type="text"
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    placeholder="Enter your name"
                    maxLength={40}
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#18181D] px-3 text-sm text-white placeholder:text-[#71717A] outline-none focus:border-[#0EA5E9]/50"
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Room name (optional)</span>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Movie night with friends"
                  maxLength={80}
                  className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#18181D] px-3 text-sm text-white placeholder:text-[#71717A] outline-none focus:border-[#0EA5E9]/50"
                />
              </label>
            </div>

            {/* Media picker */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Pick a title</span>
              {selectedMedia ? (
                <div className="flex items-center gap-3 rounded-xl border border-[#0EA5E9]/30 bg-[#0EA5E9]/5 p-3">
                  <div className="relative h-20 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-[#1a1a1f]">
                    {selectedMedia.posterPath ? (
                      <Image
                        src={`https://image.tmdb.org/t/p/w185${selectedMedia.posterPath}`}
                        alt={selectedMedia.title}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center"><Film className="h-5 w-5 text-[#71717A]" /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{selectedMedia.title}</p>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      {selectedMedia.mediaType === "movie" ? "Movie" : selectedMedia.mediaType === "anime" ? "Anime" : "Series"}
                      {selectedMedia.releaseDate ? ` · ${formatYear(selectedMedia.releaseDate)}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setSelectedMedia(null); setMediaQuery(""); }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white"
                    aria-label="Remove selected title"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    type="text"
                    value={mediaQuery}
                    onChange={(e) => setMediaQuery(e.target.value)}
                    placeholder="Search for a movie or series..."
                    className="h-11 w-full rounded-xl border border-white/[0.1] bg-[#18181D] py-2 pl-10 pr-3 text-sm text-white placeholder:text-[#71717A] outline-none focus:border-[#0EA5E9]/50"
                  />
                  {searchingMedia && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#71717A]" />
                  )}

                  {mediaResults.length > 0 && mediaQuery.trim() && (
                    <div className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-white/[0.1] bg-[#18181D] p-1.5 shadow-2xl">
                      {mediaResults.map((item) => (
                        <button
                          key={`${item.mediaType}-${item.id}`}
                          type="button"
                          onClick={() => {
                            setSelectedMedia(item);
                            setMediaQuery("");
                            setMediaResults([]);
                            if (!roomName) setRoomName(`${item.title} Watch Party`);
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/[0.06]"
                        >
                          <div className="relative h-12 w-8 flex-shrink-0 overflow-hidden rounded bg-[#25252b]">
                            {item.posterPath && (
                              <Image
                                src={`https://image.tmdb.org/t/p/w92${item.posterPath}`}
                                alt={item.title}
                                fill
                                className="object-cover"
                                sizes="32px"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-white">{item.title}</p>
                            <p className="text-[11px] text-[#A1A1AA]">
                              {item.mediaType === "movie" ? "Movie" : "Series"} {item.releaseDate ? `· ${formatYear(item.releaseDate)}` : ""}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                    isPublic ? "border-[#0EA5E9]/40 bg-[#0EA5E9]/10 text-[#7DD3FC]" : "border-white/[0.1] bg-white/[0.03] text-[#A1A1AA] hover:text-white",
                  )}
                >
                  <Globe className="h-3.5 w-3.5" />
                  Public
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                    !isPublic ? "border-[#0EA5E9]/40 bg-[#0EA5E9]/10 text-[#7DD3FC]" : "border-white/[0.1] bg-white/[0.03] text-[#A1A1AA] hover:text-white",
                  )}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Private
                </button>
              </div>

              <button
                type="button"
                onClick={handleCreate}
                disabled={!canCreate || creating}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0EA5E9] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(14,165,233,0.25)] transition-all hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-white" />}
                Create room
              </button>
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-200">
                {error}
              </p>
            )}
          </div>
        </section>

        {/* Public rooms */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Public rooms</h2>
              <p className="text-sm text-[#A1A1AA]">Join a room that&apos;s already watching.</p>
            </div>
            <button
              type="button"
              onClick={fetchRooms}
              className="text-xs font-medium text-[#A1A1AA] underline decoration-white/20 underline-offset-2 hover:text-white"
            >
              Refresh
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {loadingRooms && (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton h-20 w-full rounded-xl" />
                ))}
              </div>
            )}

            {!loadingRooms && rooms.length === 0 && (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-10 text-center">
                <Users className="mx-auto h-8 w-8 text-[#3F3F46]" />
                <p className="mt-3 text-sm font-medium text-white">No public rooms yet</p>
                <p className="mt-1 text-xs text-[#71717A]">Be the first to start a watch party.</p>
              </div>
            )}

            {!loadingRooms && rooms.map((room) => (
              <Link
                key={room.id}
                href={`/watch_party/${room.id}`}
                className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition-colors hover:border-white/[0.14] hover:bg-white/[0.04]"
              >
                <div className="relative h-16 w-11 flex-shrink-0 overflow-hidden rounded-lg bg-[#1a1a1f]">
                  {room.posterPath ? (
                    <Image
                      src={`https://image.tmdb.org/t/p/w185${room.posterPath}`}
                      alt={room.mediaTitle}
                      fill
                      className="object-cover"
                      sizes="44px"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center"><Film className="h-4 w-4 text-[#71717A]" /></div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{room.name}</p>
                  <p className="mt-0.5 truncate text-xs text-[#A1A1AA]">
                    {room.mediaTitle} · hosted by {room.hostName}
                  </p>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[#71717A]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {room.participantCount}
                    </span>
                    <span className={cn("inline-flex items-center gap-1", room.isPlaying ? "text-[#10B981]" : "")}>
                      <span className={cn("inline-block h-1.5 w-1.5 rounded-full", room.isPlaying ? "bg-[#10B981]" : "bg-[#71717A]")} />
                      {room.isPlaying ? "Playing" : "Paused"}
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 flex-shrink-0 text-[#71717A]" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
