"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import {
  Clock,
  Loader2,
  Radio,
  Search,
  Tv,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Category = "All" | "News" | "Sports" | "Entertainment" | "Music" | "Movies" | "Docs";

interface Channel {
  id: string;
  name: string;
  description: string;
  category: Exclude<Category, "All">;
  country: string;
  streamUrl: string;
  accent: string;
  logoText: string;
}

interface EpgProgram {
  id: string;
  title: string;
  start: Date;
  end: Date;
  category: string;
}

const CHANNELS: Channel[] = [
  {
    id: "cinewave-action",
    name: "Cinewave Action",
    description: "High-octane movies and adrenaline-fueled entertainment, 24/7.",
    category: "Movies",
    country: "Global",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    accent: "#0EA5E9",
    logoText: "CA",
  },
  {
    id: "cinewave-docs",
    name: "Cinewave Docs",
    description: "Documentaries and real stories from around the world.",
    category: "Docs",
    country: "Global",
    streamUrl: "https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8",
    accent: "#10B981",
    logoText: "CD",
  },
  {
    id: "cinewave-music",
    name: "Cinewave Music",
    description: "Music videos, live sessions, and ambient soundscapes.",
    category: "Music",
    country: "Global",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    accent: "#EC4899",
    logoText: "CM",
  },
  {
    id: "dw-news",
    name: "DW English",
    description: "International news and analysis from Deutsche Welle.",
    category: "News",
    country: "Germany",
    streamUrl: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8",
    accent: "#3B82F6",
    logoText: "DW",
  },
  {
    id: "france24",
    name: "France 24 English",
    description: "Global news coverage from France 24.",
    category: "News",
    country: "France",
    streamUrl: "https://static.france24.com/live/F24_EN_HI_HLS/live_web.m3u8",
    accent: "#2563EB",
    logoText: "F24",
  },
  {
    id: "aljazeera",
    name: "Al Jazeera English",
    description: "Breaking news and in-depth reporting from around the globe.",
    category: "News",
    country: "Qatar",
    streamUrl: "https://live-hls-web-aje.getaj.net/AJE/index.m3u8",
    accent: "#F59E0B",
    logoText: "AJ",
  },
  {
    id: "cinewave-sports",
    name: "Cinewave Sports",
    description: "Highlights, replays, and sports entertainment.",
    category: "Sports",
    country: "Global",
    streamUrl: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
    accent: "#F97316",
    logoText: "CS",
  },
  {
    id: "cinewave-ent",
    name: "Cinewave Entertainment",
    description: "Series marathons, reality, and feel-good TV.",
    category: "Entertainment",
    country: "Global",
    streamUrl: "https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8",
    accent: "#8B5CF6",
    logoText: "CE",
  },
];

const CATEGORIES: Category[] = ["All", "News", "Sports", "Entertainment", "Music", "Movies", "Docs"];

function buildEpg(channel: Channel): EpgProgram[] {
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const titlesByCategory: Record<string, string[]> = {
    News: ["Morning Brief", "Global Headlines", "World Report", "Business Update", "Evening Bulletin", "Late Night Insight"],
    Sports: ["Match Highlights", "Game Day Live", "Sports Desk", "The Replay", "Athlete Spotlight", "Final Whistle"],
    Entertainment: ["Feel Good Hour", "Series Marathon", "Reality Picks", "Comedy Block", "Prime Time Mix", "Late Lounge"],
    Music: ["Top Hits", "Indie Sessions", "Chill Beats", "Live Stage", "Midnight Mix", "Acoustic Hour"],
    Movies: ["Action Feature", "Classic Cinema", "Director's Cut", "Prime Time Movie", "Late Night Thriller", "Indie Spotlight"],
    Docs: ["Nature Frontiers", "History Uncovered", "Science Now", "Human Stories", "Planet Earth", "Tech Horizons"],
  };
  const titles = titlesByCategory[channel.category] || ["Program"];
  const programs: EpgProgram[] = [];
  let cursor = new Date(startOfDay);
  let i = 0;
  // 30-minute blocks across the day
  while (cursor.getTime() < startOfDay.getTime() + 24 * 60 * 60 * 1000) {
    const duration = 30 + (i % 2) * 30; // 30 or 60 min
    const end = new Date(cursor.getTime() + duration * 60 * 1000);
    programs.push({
      id: `${channel.id}-${i}`,
      title: titles[i % titles.length],
      start: new Date(cursor),
      end,
      category: channel.category,
    });
    cursor = end;
    i++;
  }
  return programs;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function LiveTVView() {
  const [category, setCategory] = useState<Category>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(CHANNELS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHANNELS.filter((c) => {
      if (category !== "All" && c.category !== category) return false;
      if (q && !`${c.name} ${c.description} ${c.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, query]);

  const selected = useMemo(
    () => CHANNELS.find((c) => c.id === selectedId) || CHANNELS[0],
    [selectedId],
  );

  const epg = useMemo(() => buildEpg(selected), [selected]);
  const now = new Date();
  const currentProgram = epg.find((p) => now >= p.start && now < p.end) || null;
  const upcoming = epg.filter((p) => p.start >= now).slice(0, 6);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;

    setLoading(true);
    setPlayerError(null);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const onPlaying = () => {
      setLoading(false);
      setIsPlaying(true);
    };
    const onWaiting = () => setLoading(true);
    const onError = () => {
      setLoading(false);
      setPlayerError("This stream couldn't be loaded right now. Try another channel.");
    };

    video.addEventListener("playing", onPlaying);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("error", onError);

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hlsRef.current = hls;
      hls.loadSource(selected.streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {
          // Autoplay may be blocked; user can press play
          setLoading(false);
        });
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setLoading(false);
          setPlayerError("Stream unavailable. Please try another channel.");
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = selected.streamUrl;
      video.play().catch(() => setLoading(false));
    } else {
      setPlayerError("HLS playback is not supported in this browser.");
      setLoading(false);
    }

    return () => {
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("error", onError);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [selected]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
  }, [muted]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0EA5E9]">Live TV</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Tune in, <span className="text-[#0EA5E9]">right now</span>.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
          Browse live channels across news, entertainment, music, and more. No sign-up, no ads.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {/* Player */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-black shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
            <div className="relative aspect-video w-full bg-black">
              <video
                ref={videoRef}
                className="h-full w-full bg-black"
                playsInline
                autoPlay
                muted={muted}
                controls={false}
              />

              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <div className="flex items-center gap-3 rounded-full border border-white/[0.1] bg-black/60 px-4 py-2 text-sm text-white backdrop-blur-md">
                    <Loader2 className="h-4 w-4 animate-spin text-[#0EA5E9]" />
                    Connecting...
                  </div>
                </div>
              )}

              {playerError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70 p-6">
                  <div className="max-w-sm text-center">
                    <Tv className="mx-auto h-8 w-8 text-[#71717A]" />
                    <p className="mt-3 text-sm text-[#D4D4D8]">{playerError}</p>
                  </div>
                </div>
              )}

              <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-lg">
                  <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  Live
                </span>
                <span className="inline-flex items-center rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md">
                  {selected.name}
                </span>
              </div>

              <div className="absolute bottom-4 right-4">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/55 text-white backdrop-blur-md hover:bg-black/75"
                  aria-label={muted ? "Unmute" : "Mute"}
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div
                  className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                  style={{ backgroundColor: selected.accent }}
                >
                  {selected.logoText}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white">{selected.name}</h2>
                  <p className="mt-1 text-sm text-[#A1A1AA]">{selected.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#A1A1AA]">
                    <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5">{selected.category}</span>
                    <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5">{selected.country}</span>
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <Wifi className="h-3 w-3" />
                      HLS
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* EPG */}
            <div className="mt-5 border-t border-white/[0.06] pt-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#71717A]">
                  Program Guide
                </p>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                  <Clock className="h-3.5 w-3.5" />
                  {formatTime(now)}
                </span>
              </div>

              {currentProgram && (
                <div className="mt-3 rounded-xl border border-[#0EA5E9]/20 bg-[#0EA5E9]/5 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#7DD3FC]">Now playing</p>
                      <p className="mt-1 text-sm font-semibold text-white">{currentProgram.title}</p>
                    </div>
                    <p className="text-xs tabular-nums text-[#A1A1AA]">
                      {formatTime(currentProgram.start)} – {formatTime(currentProgram.end)}
                    </p>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-[#0EA5E9]"
                      style={{
                        width: `${Math.min(100, Math.max(0, ((now.getTime() - currentProgram.start.getTime()) / (currentProgram.end.getTime() - currentProgram.start.getTime())) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="mt-3 space-y-2">
                {upcoming.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-white/[0.03]">
                    <div className="flex items-center gap-3">
                      <span className="w-14 text-xs tabular-nums text-[#71717A]">{formatTime(p.start)}</span>
                      <span className="text-sm text-[#D4D4D8]">{p.title}</span>
                    </div>
                    <span className="text-[11px] text-[#71717A]">{Math.round((p.end.getTime() - p.start.getTime()) / 60000)} min</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Channel list */}
        <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-white">Channels</h3>
            <span className="text-xs text-[#71717A] tabular-nums">{filtered.length} channels</span>
          </div>

          <div className="mt-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search channels..."
                className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#18181D] py-2 pl-9 pr-3 text-sm text-white placeholder:text-[#71717A] outline-none focus:border-[#0EA5E9]/50"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors",
                  category === c
                    ? "border-[#0EA5E9]/40 bg-[#0EA5E9]/10 text-[#7DD3FC]"
                    : "border-white/[0.1] bg-white/[0.03] text-[#A1A1AA] hover:text-white",
                )}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-2 max-h-[640px] overflow-y-auto pr-1">
            {filtered.map((channel) => {
              const active = channel.id === selectedId;
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => setSelectedId(channel.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                    active
                      ? "border-[#0EA5E9]/35 bg-[#0EA5E9]/[0.07]"
                      : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.14] hover:bg-white/[0.04]",
                  )}
                >
                  <div
                    className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                    style={{ backgroundColor: channel.accent }}
                  >
                    {channel.logoText}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-white">{channel.name}</p>
                      {active && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-red-300">
                          <span className="h-1 w-1 rounded-full bg-red-400" />
                          Live
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#A1A1AA]">{channel.description}</p>
                  </div>
                  <span className="hidden text-[10px] text-[#71717A] sm:inline">{channel.category}</span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="py-10 text-center text-sm text-[#A1A1AA]">
                No channels match your filters.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
