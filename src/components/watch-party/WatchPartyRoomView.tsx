"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Link2,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Popcorn,
  Radio,
  RefreshCw,
  Share2,
  SkipForward,
  Users,
} from "lucide-react";
import { WatchPartySidebar } from "./WatchPartySidebar";
import { cn, formatClock } from "@/lib/utils";
import { pickAvatarColor } from "@/lib/constants";
import type { ChatMessage, WatchPartyParticipantState } from "@/lib/types";
import { useParticipantIdentity } from "@/hooks/useParticipantIdentity";

interface RoomState {
  id: string;
  name: string;
  hostName: string;
  hostId: string;
  mediaType: "movie" | "tv" | "anime";
  mediaId: number;
  mediaTitle: string;
  posterPath: string | null;
  backdropPath: string | null;
  seasonNumber: number | null;
  episodeNumber: number | null;
  sourceIndex: number;
  isPlaying: boolean;
  currentTimeSeconds: number;
  playbackUpdatedAt: string;
  isPublic: boolean;
  createdAt: string;
  computedTimeSeconds: number;
}

interface FloatingReaction {
  id: string;
  emoji: string;
  left: number;
}

function buildSources(room: RoomState) {
  const { mediaType, mediaId, seasonNumber, episodeNumber } = room;
  const s = seasonNumber || 1;
  const e = episodeNumber || 1;
  const bingeServers = "80,85,81,87,86,95,92,88,82,84,93,94,91";
  if (mediaType === "movie") {
    return [
      { key: "bingeapi", label: "Server 1", url: `https://bingeapi.st/embed/movie/${mediaId}?bg=09090b&servers=${bingeServers}` },
      { key: "vidsrc-cc", label: "Server 2", url: `https://vidsrc.cc/v2/embed/movie/${mediaId}?autoPlay=true` },
      { key: "videasy", label: "Server 3", url: `https://player.videasy.net/movie/${mediaId}?color=0EA5E9` },
      { key: "vidlink", label: "Server 4", url: `https://vidlink.pro/movie/${mediaId}?primaryColor=0EA5E9&autoplay=true` },
    ];
  }
  return [
    { key: "bingeapi", label: "Server 1", url: `https://bingeapi.st/embed/tv/${mediaId}/${s}/${e}?bg=09090b&servers=${bingeServers}` },
    { key: "vidsrc-cc", label: "Server 2", url: `https://vidsrc.cc/v2/embed/tv/${mediaId}/${s}/${e}?autoPlay=true` },
    { key: "videasy", label: "Server 3", url: `https://player.videasy.net/tv/${mediaId}/${s}/${e}?color=0EA5E9&nextEpisode=true&autoplayNextEpisode=true` },
    { key: "vidlink", label: "Server 4", url: `https://vidlink.pro/tv/${mediaId}/${s}/${e}?primaryColor=0EA5E9&autoplay=true&nextbutton=true` },
  ];
}

export function WatchPartyRoomView({ roomId }: { roomId: string }) {
  const { participantId, displayName, saveDisplayName } = useParticipantIdentity();
  const [nameInput, setNameInput] = useState("");
  const [joined, setJoined] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [participants, setParticipants] = useState<WatchPartyParticipantState[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const [iframeNonce, setIframeNonce] = useState(0);

  const lastReactionSeenRef = useRef<string>("");
  const seenReactionIdsRef = useRef<Set<string>>(new Set());
  const roomRef = useRef<RoomState | null>(null);

  const isHost = room?.hostId === participantId;
  const avatarColor = useMemo(() => pickAvatarColor(participantId || "guest"), [participantId]);

  const sources = useMemo(() => (room ? buildSources(room) : []), [room]);
  const activeSourceIndex = room ? Math.min(room.sourceIndex, Math.max(0, sources.length - 1)) : 0;
  const activeSource = sources[activeSourceIndex];

  // Join room
  const joinRoom = useCallback(
    async (name: string) => {
      if (!participantId || !name.trim()) return;
      try {
        const res = await fetch(`/api/watch-party/rooms/${roomId}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ participantId, name: name.trim() }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Failed to join room");
        }
        saveDisplayName(name.trim());
        setJoined(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to join room");
      }
    },
    [participantId, roomId, saveDisplayName],
  );

  // Auto-join if name already stored
  useEffect(() => {
    if (!participantId || !displayName || joined) return;
    let cancelled = false;
    async function autoJoin() {
      try {
        const res = await fetch(`/api/watch-party/rooms/${roomId}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ participantId, name: displayName.trim() }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Failed to join room");
        }
        if (!cancelled) setJoined(true);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to join room");
      }
    }
    void autoJoin();
    return () => {
      cancelled = true;
    };
  }, [participantId, displayName, joined, roomId]);

  // Poll room state
  const fetchState = useCallback(async () => {
    try {
      if (!lastReactionSeenRef.current) {
        lastReactionSeenRef.current = new Date(Date.now() - 5000).toISOString();
      }
      const res = await fetch(`/api/watch-party/rooms/${roomId}?reactionsSince=${encodeURIComponent(lastReactionSeenRef.current)}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        if (res.status === 404) {
          setError("Room not found");
          setLoading(false);
          return;
        }
        throw new Error("Failed to fetch room");
      }
      const data = await res.json() as {
        room: RoomState;
        participants: WatchPartyParticipantState[];
        messages: ChatMessage[];
        reactions: Array<{ id: string; emoji: string; participantName: string; createdAt: string }>;
        serverTime: string;
      };

      const prev = roomRef.current;
      const next = data.room;

      // Detect meaningful changes that should reload the iframe
      const shouldReload =
        prev &&
        (prev.mediaId !== next.mediaId ||
          prev.mediaType !== next.mediaType ||
          prev.seasonNumber !== next.seasonNumber ||
          prev.episodeNumber !== next.episodeNumber ||
          prev.sourceIndex !== next.sourceIndex);

      setRoom(next);
      roomRef.current = next;
      setParticipants(data.participants || []);
      setMessages(data.messages || []);
      setError(null);
      setLoading(false);

      if (shouldReload) {
        setIframeNonce((n) => n + 1);
      }

      // Handle reactions
      if (data.reactions && data.reactions.length > 0) {
        const newOnes = data.reactions.filter((r) => !seenReactionIdsRef.current.has(r.id));
        if (newOnes.length > 0) {
          for (const r of newOnes) {
            seenReactionIdsRef.current.add(r.id);
          }
          const latest = newOnes[0];
          lastReactionSeenRef.current = latest.createdAt;

          // Spawn floating reactions (limit to avoid spam)
          const toShow = newOnes.slice(0, 5);
          const floats: FloatingReaction[] = toShow.map((r) => ({
            id: r.id,
            emoji: r.emoji,
            left: 15 + Math.random() * 70,
          }));
          setFloatingReactions((prevFloats) => [...prevFloats, ...floats]);
          window.setTimeout(() => {
            setFloatingReactions((prevFloats) =>
              prevFloats.filter((f) => !floats.some((nf) => nf.id === f.id)),
            );
          }, 1800);
        }
      }
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      if (!active) return;
      await fetchState();
    };
    const initialTimer = window.setTimeout(() => {
      void poll();
    }, 0);
    const t = window.setInterval(() => {
      void poll();
    }, 2000);
    return () => {
      active = false;
      window.clearTimeout(initialTimer);
      window.clearInterval(t);
    };
  }, [fetchState]);

  // Heartbeat
  useEffect(() => {
    if (!joined || !participantId) return;
    const beat = async () => {
      try {
        await fetch(`/api/watch-party/rooms/${roomId}/heartbeat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ participantId }),
        });
      } catch {
        // ignore
      }
    };
    beat();
    const t = window.setInterval(beat, 15000);
    return () => window.clearInterval(t);
  }, [joined, participantId, roomId]);

  const sendAction = async (action: string, payload: Record<string, unknown> = {}) => {
    if (!participantId) return;
    try {
      await fetch(`/api/watch-party/rooms/${roomId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId, action, ...payload }),
      });
      // Optimistic refresh
      fetchState();
    } catch (e) {
      console.error(e);
    }
  };

  const sendMessage = async (text: string) => {
    if (!participantId || !displayName) return;
    try {
      await fetch(`/api/watch-party/rooms/${roomId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId,
          name: displayName,
          avatarColor,
          message: text,
          kind: "message",
        }),
      });
      fetchState();
    } catch (e) {
      console.error(e);
    }
  };

  const sendReaction = async (emoji: string) => {
    if (!participantId || !displayName) return;
    try {
      await fetch(`/api/watch-party/rooms/${roomId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId,
          name: displayName,
          avatarColor,
          kind: "reaction",
          emoji,
        }),
      });
      // local float immediately for responsiveness
      const localFloat: FloatingReaction = {
        id: `local-${Date.now()}-${Math.random()}`,
        emoji,
        left: 20 + Math.random() * 60,
      };
      setFloatingReactions((prev) => [...prev, localFloat]);
      window.setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((f) => f.id !== localFloat.id));
      }, 1800);
      fetchState();
    } catch (e) {
      console.error(e);
    }
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSourceChange = (index: number) => {
    sendAction("change_source", { sourceIndex: index });
    setIframeNonce((n) => n + 1);
  };

  const handlePlayPause = () => {
    if (!room) return;
    sendAction(room.isPlaying ? "pause" : "play", { timeSeconds: room.computedTimeSeconds });
  };

  const handleNextEpisode = () => {
    if (!room) return;
    const nextEp = (room.episodeNumber || 1) + 1;
    sendAction("change_episode", { seasonNumber: room.seasonNumber || 1, episodeNumber: nextEp });
  };

  const handlePrevEpisode = () => {
    if (!room) return;
    const prevEp = Math.max(1, (room.episodeNumber || 1) - 1);
    sendAction("change_episode", { seasonNumber: room.seasonNumber || 1, episodeNumber: prevEp });
  };

  // Name gate
  if (!participantId) {
    return (
      <div className="container-shell flex min-h-[60vh] items-center justify-center pt-28">
        <Loader2 className="h-6 w-6 animate-spin text-[#0EA5E9]" />
      </div>
    );
  }

  if (!joined && !displayName) {
    return (
      <main className="container-shell pt-28 pb-16 sm:pt-32">
        <div className="mx-auto max-w-md rounded-2xl border border-white/[0.08] bg-[#121216] p-6 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0EA5E9]/15 text-[#0EA5E9]">
            <Users className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white">Join the watch party</h1>
          <p className="mt-2 text-sm text-[#A1A1AA]">Enter your name so others know who you are.</p>
          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Your name</span>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g. Alex"
                maxLength={40}
                className="h-11 w-full rounded-xl border border-white/[0.1] bg-[#18181D] px-3 text-sm text-white placeholder:text-[#71717A] outline-none focus:border-[#0EA5E9]/50"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && nameInput.trim().length >= 2) {
                    joinRoom(nameInput.trim());
                  }
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => joinRoom(nameInput.trim())}
              disabled={nameInput.trim().length < 2}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0EA5E9] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#38BDF8] disabled:opacity-50"
            >
              Join room
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="container-shell flex min-h-[70vh] items-center justify-center pt-28">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0EA5E9]" />
          <p className="mt-4 text-sm text-[#A1A1AA]">Loading room...</p>
        </div>
      </main>
    );
  }

  if (error || !room) {
    return (
      <main className="container-shell flex min-h-[70vh] items-center justify-center pt-28">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
            <Popcorn className="h-7 w-7 text-[#71717A]" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-white">Room not found</h1>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            {error || "This watch party room doesn't exist or may have been removed."}
          </p>
          <Link
            href="/watch_party"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0EA5E9] px-5 py-3 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Watch Party
          </Link>
        </div>
      </main>
    );
  }

  const isSeries = room.mediaType !== "movie";

  return (
    <main className="container-shell pt-24 pb-10 sm:pt-28">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/watch_party"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:bg-white/[0.08]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All rooms
            </Link>
            <span className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
              room.isPlaying
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-white/[0.1] bg-white/[0.04] text-[#A1A1AA]",
            )}>
              <span className={cn("h-1.5 w-1.5 rounded-full", room.isPlaying ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" : "bg-[#71717A]")} />
              {room.isPlaying ? "Playing" : "Paused"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#A1A1AA]">
              <Users className="h-3 w-3" />
              <span className="tabular-nums">{participants.filter((p) => p.isActive).length}</span> watching
            </span>
          </div>
          <h1 className="mt-3 truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {room.name}
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Watching <span className="text-white">{room.mediaTitle}</span>
            {isSeries && room.seasonNumber && room.episodeNumber && (
              <span className="text-[#D4D4D8]"> · S{room.seasonNumber} E{room.episodeNumber}</span>
            )}
            <span className="text-[#71717A]"> · Hosted by {room.hostName}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyInvite}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.08]"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Link2 className="h-4 w-4" />}
            {copied ? "Link copied" : "Invite"}
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.08] lg:hidden"
          >
            <MessageCircle className="h-4 w-4" />
            Chat
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,0.85fr)]">
        {/* Player column */}
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-black shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
            <div className="relative aspect-video w-full bg-black">
              {activeSource ? (
                <iframe
                  key={`${activeSource.key}-${room.mediaId}-${room.seasonNumber}-${room.episodeNumber}-${room.sourceIndex}-${iframeNonce}`}
                  src={activeSource.url}
                  title={room.mediaTitle}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  allowFullScreen
                  referrerPolicy="origin"
                  sandbox="allow-scripts allow-same-origin allow-forms"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#71717A]">
                  No source available
                </div>
              )}

              {/* Floating reactions overlay */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {floatingReactions.map((r) => (
                  <span
                    key={r.id}
                    className="animate-float-up absolute bottom-8 text-3xl"
                    style={{ left: `${r.left}%` }}
                  >
                    {r.emoji}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Sync controls */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePlayPause}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#0EA5E9] text-white shadow-[0_6px_20px_rgba(14,165,233,0.35)] transition-transform hover:scale-105"
                  aria-label={room.isPlaying ? "Pause for everyone" : "Play for everyone"}
                >
                  {room.isPlaying ? <Pause className="h-5 w-5 fill-white" /> : <Play className="ml-0.5 h-5 w-5 fill-white" />}
                </button>
                <div>
                  <p className="text-sm font-medium text-white">
                    {room.isPlaying ? "Playing for everyone" : "Paused for everyone"}
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    {isHost ? "You are the host — your controls sync the room." : "Host controls are synced to this room."}
                    {" "}
                    <span className="tabular-nums text-[#71717A]">~{formatClock(room.computedTimeSeconds)}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isSeries && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevEpisode}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.08]"
                    >
                      Prev ep
                    </button>
                    <button
                      type="button"
                      onClick={handleNextEpisode}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.08]"
                    >
                      Next ep
                      <SkipForward className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIframeNonce((n) => n + 1);
                    fetchState();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.08]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Resync
                </button>
                <Link
                  href={`/watch/${room.mediaType === "movie" ? "movie" : room.mediaType === "anime" ? "anime" : "tv"}/${room.mediaId}${isSeries ? `?season=${room.seasonNumber || 1}&episode=${room.episodeNumber || 1}` : ""}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.08]"
                >
                  Open title
                </Link>
              </div>
            </div>

            {/* Source switcher */}
            <div className="mt-4 border-t border-white/[0.06] pt-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#71717A]">Source</p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">Switching source syncs for everyone in the room.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {sources.map((s, idx) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => handleSourceChange(idx)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all",
                        idx === activeSourceIndex
                          ? "border-[#0EA5E9]/50 bg-[#0EA5E9]/15 text-[#7DD3FC]"
                          : "border-white/[0.1] bg-white/[0.03] text-[#D4D4D8] hover:border-white/[0.2] hover:bg-white/[0.06]",
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", idx === activeSourceIndex ? "bg-[#0EA5E9]" : "bg-[#52525B]")} />
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Now playing info */}
          <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-4">
            <div className="relative h-24 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-[#1a1a1f]">
              {room.posterPath ? (
                <Image
                  src={`https://image.tmdb.org/t/p/w185${room.posterPath}`}
                  alt={room.mediaTitle}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Popcorn className="h-5 w-5 text-[#71717A]" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#71717A]">Now playing</p>
              <p className="mt-1 truncate text-lg font-semibold text-white">{room.mediaTitle}</p>
              <p className="mt-1 text-sm text-[#A1A1AA]">
                {room.mediaType === "movie" ? "Movie" : room.mediaType === "anime" ? "Anime" : "Series"}
                {isSeries && room.seasonNumber && room.episodeNumber ? ` · Season ${room.seasonNumber}, Episode ${room.episodeNumber}` : ""}
              </p>
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-[#A1A1AA]">
                <Radio className="h-3.5 w-3.5 text-[#0EA5E9]" />
                Live sync
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar column */}
        <div className={cn("min-h-[520px] lg:min-h-0", !sidebarOpen && "hidden lg:block")}>
          <WatchPartySidebar
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            messages={messages}
            participants={participants}
            currentParticipantId={participantId}
            onSendMessage={sendMessage}
            onSendReaction={sendReaction}
          />
        </div>
      </div>
    </main>
  );
}
