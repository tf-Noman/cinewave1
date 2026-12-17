"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Hls from "hls.js";
import {
  AlertTriangle,
  Captions,
  ChevronDown,
  Expand,
  Languages,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Settings,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn, formatClock } from "@/lib/utils";

export interface PlayerSource {
  key: string;
  label: string;
  type: "embed" | "youtube" | "hls";
  url: string;
  note?: string;
}

interface PlayerShellProps {
  title: string;
  sources: PlayerSource[];
  initialSourceIndex?: number;
  onSourceChange?: (index: number) => void;
  poster?: string | null;
  autoPlay?: boolean;
}

const QUALITY_OPTIONS = ["Auto", "1080p", "720p", "480p"];
const AUDIO_OPTIONS = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "ja", label: "Japanese" },
];
const SUBTITLE_OPTIONS = [
  { code: "off", label: "Off" },
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "ja", label: "Japanese" },
];

export function PlayerShell({
  title,
  sources,
  initialSourceIndex = 0,
  onSourceChange,
  poster,
  autoPlay = false,
}: PlayerShellProps) {
  const [sourceIndex, setSourceIndex] = useState(initialSourceIndex);
  const [theater, setTheater] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState("Auto");
  const [audioTrack, setAudioTrack] = useState("en");
  const [subtitleTrack, setSubtitleTrack] = useState("off");
  const [showSettings, setShowSettings] = useState(false);
  const [showCaptions, setShowCaptions] = useState(false);
  const [showAudio, setShowAudio] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const pipSupported = useSyncExternalStore(
    () => () => {},
    () => "pictureInPictureEnabled" in document,
    () => false,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const safeSourceIndex = Math.min(sourceIndex, Math.max(0, sources.length - 1));
  const source = sources[safeSourceIndex] || sources[0];
  const isNative = source?.type === "hls";

  // HLS setup
  useEffect(() => {
    const video = videoRef.current;
    if (!isNative || !video || !source) return;

    const cleanup = () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };

    if (source.type !== "hls") {
      cleanup();
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        capLevelToPlayerSize: true,
      });
      hlsRef.current = hls;
      hls.loadSource(source.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (autoPlay) {
          video.play().catch(() => {});
        }
      });
      hls.on(Hls.Events.LEVEL_SWITCHED, () => {
        // could reflect quality
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = source.url;
      if (autoPlay) {
        video.play().catch(() => {});
      }
    }

    return cleanup;
  }, [source, isNative, autoPlay]);

  // Sync video state
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isNative) return;
    const onTime = () => setCurrentTime(video.currentTime || 0);
    const onDuration = () => setDuration(video.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("durationchange", onDuration);
    video.addEventListener("loadedmetadata", onDuration);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    return () => {
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("durationchange", onDuration);
      video.removeEventListener("loadedmetadata", onDuration);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
    };
  }, [isNative, safeSourceIndex]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = muted ? 0 : volume;
    video.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const handleSourceChange = (index: number) => {
    setSourceIndex(index);
    setIframeKey((k) => k + 1);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(autoPlay);
    onSourceChange?.(index);
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video || !isNative) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const handleSeek = (value: number) => {
    const video = videoRef.current;
    if (!video || !isNative) return;
    video.currentTime = value;
    setCurrentTime(value);
  };

  const handleSkip = (delta: number) => {
    const video = videoRef.current;
    if (!video || !isNative) return;
    const next = Math.min(Math.max(0, video.currentTime + delta), duration || video.duration || 0);
    video.currentTime = next;
    setCurrentTime(next);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const togglePip = async () => {
    const video = videoRef.current;
    if (!video || !isNative) return;
    try {
      const doc = document as Document & {
        pictureInPictureElement?: Element | null;
        exitPictureInPicture?: () => Promise<void>;
      };
      const vid = video as HTMLVideoElement & {
        requestPictureInPicture?: () => Promise<void>;
      };
      if (doc.pictureInPictureElement) {
        await doc.exitPictureInPicture?.();
      } else if (doc.pictureInPictureEnabled && vid.requestPictureInPicture) {
        await vid.requestPictureInPicture();
      }
    } catch {
      // ignore
    }
  };

  const applyQuality = (q: string) => {
    setQuality(q);
    const hls = hlsRef.current;
    if (!hls) return;
    if (q === "Auto") {
      hls.currentLevel = -1;
      return;
    }
    const height = parseInt(q, 10);
    const levelIndex = hls.levels.findIndex((l) => l.height === height);
    if (levelIndex >= 0) {
      hls.currentLevel = levelIndex;
    } else {
      // pick closest
      let closest = -1;
      let diff = Infinity;
      hls.levels.forEach((l, i) => {
        const d = Math.abs((l.height || 0) - height);
        if (d < diff) {
          diff = d;
          closest = i;
        }
      });
      if (closest >= 0) hls.currentLevel = closest;
    }
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={cn("w-full", theater && "bg-black")}>
      <div
        ref={containerRef}
        className={cn(
          "group/player relative overflow-hidden bg-black",
          theater
            ? "mx-auto w-full max-w-[1800px]"
            : "rounded-2xl border border-white/[0.08] shadow-[0_20px_60px_rgba(0,0,0,0.45)]",
        )}
      >
        <div className={cn("relative w-full bg-black", theater ? "aspect-video max-h-[82vh]" : "aspect-video")}>
          {source?.type === "hls" ? (
            <video
              ref={videoRef}
              className="h-full w-full bg-black"
              poster={poster || undefined}
              playsInline
              controls={false}
              onClick={togglePlay}
            />
          ) : source?.type === "youtube" ? (
            <iframe
              key={`${source.key}-${iframeKey}`}
              src={source.url}
              title={title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <iframe
              key={`${source.key}-${iframeKey}`}
              src={source.url}
              title={title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
              referrerPolicy="origin"
              sandbox="allow-scripts allow-same-origin allow-forms"
            />
          )}

          {/* Native controls overlay */}
          {isNative && (
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-transparent to-black/10 opacity-0 transition-opacity duration-300 group-hover/player:opacity-100 group-focus-within/player:opacity-100">
              <div className="pointer-events-auto px-4 pb-4 pt-10 sm:px-5">
                {/* Progress */}
                <div className="mb-3 flex items-center gap-3">
                  <span className="w-12 text-[11px] tabular-nums text-[#D4D4D8]">
                    {formatClock(currentTime)}
                  </span>
                  <div className="relative flex-1">
                    <input
                      type="range"
                      min={0}
                      max={duration || 0}
                      step={0.1}
                      value={currentTime}
                      onChange={(e) => handleSeek(Number(e.target.value))}
                      className="relative z-10 w-full"
                      aria-label="Seek"
                    />
                    <div
                      className="pointer-events-none absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#0EA5E9]"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="w-12 text-right text-[11px] tabular-nums text-[#D4D4D8]">
                    {formatClock(duration)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition-transform hover:scale-105"
                      aria-label={isPlaying ? "Pause" : "Play"}
                    >
                      {isPlaying ? <Pause className="h-4 w-4 fill-black" /> : <Play className="h-4 w-4 fill-black ml-0.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSkip(-10)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 hover:bg-white/10"
                      aria-label="Rewind 10 seconds"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSkip(10)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 hover:bg-white/10"
                      aria-label="Forward 10 seconds"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>

                    <div className="ml-1 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMuted((m) => !m)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 hover:bg-white/10"
                        aria-label={muted ? "Unmute" : "Mute"}
                      >
                        {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={muted ? 0 : volume}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setVolume(v);
                          if (v > 0) setMuted(false);
                        }}
                        className="w-20 sm:w-24"
                        aria-label="Volume"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Captions */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCaptions((v) => !v);
                          setShowAudio(false);
                          setShowSettings(false);
                        }}
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-white/90 hover:bg-white/10",
                          subtitleTrack !== "off" && "text-[#7DD3FC]",
                        )}
                        aria-label="Subtitles"
                      >
                        <Captions className="h-4 w-4" />
                        <span className="hidden sm:inline">CC</span>
                      </button>
                      {showCaptions && (
                        <div className="absolute bottom-11 right-0 w-44 rounded-xl border border-white/10 bg-[#121216]/95 p-1.5 shadow-xl backdrop-blur-xl">
                          <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">Subtitles</p>
                          {SUBTITLE_OPTIONS.map((opt) => (
                            <button
                              key={opt.code}
                              type="button"
                              onClick={() => {
                                setSubtitleTrack(opt.code);
                                setShowCaptions(false);
                              }}
                              className={cn(
                                "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors",
                                subtitleTrack === opt.code ? "bg-white/10 text-white" : "text-[#D4D4D8] hover:bg-white/5",
                              )}
                            >
                              <span>{opt.label}</span>
                              {subtitleTrack === opt.code && <span className="text-[#0EA5E9]">●</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Audio */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAudio((v) => !v);
                          setShowCaptions(false);
                          setShowSettings(false);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-white/90 hover:bg-white/10"
                        aria-label="Audio track"
                      >
                        <Languages className="h-4 w-4" />
                        <span className="hidden sm:inline uppercase">{audioTrack}</span>
                      </button>
                      {showAudio && (
                        <div className="absolute bottom-11 right-0 w-44 rounded-xl border border-white/10 bg-[#121216]/95 p-1.5 shadow-xl backdrop-blur-xl">
                          <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">Audio</p>
                          {AUDIO_OPTIONS.map((opt) => (
                            <button
                              key={opt.code}
                              type="button"
                              onClick={() => {
                                setAudioTrack(opt.code);
                                setShowAudio(false);
                              }}
                              className={cn(
                                "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors",
                                audioTrack === opt.code ? "bg-white/10 text-white" : "text-[#D4D4D8] hover:bg-white/5",
                              )}
                            >
                              <span>{opt.label}</span>
                              {audioTrack === opt.code && <span className="text-[#0EA5E9]">●</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Quality */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSettings((v) => !v);
                          setShowCaptions(false);
                          setShowAudio(false);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-white/90 hover:bg-white/10"
                        aria-label="Quality settings"
                      >
                        <Settings className="h-4 w-4" />
                        <span className="hidden sm:inline">{quality}</span>
                      </button>
                      {showSettings && (
                        <div className="absolute bottom-11 right-0 w-44 rounded-xl border border-white/10 bg-[#121216]/95 p-1.5 shadow-xl backdrop-blur-xl">
                          <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">Quality</p>
                          {QUALITY_OPTIONS.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => {
                                applyQuality(q);
                                setShowSettings(false);
                              }}
                              className={cn(
                                "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors",
                                quality === q ? "bg-white/10 text-white" : "text-[#D4D4D8] hover:bg-white/5",
                              )}
                            >
                              <span>{q}</span>
                              {quality === q && <span className="text-[#0EA5E9]">●</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {pipSupported && (
                      <button
                        type="button"
                        onClick={togglePip}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 hover:bg-white/10"
                        aria-label="Picture in picture"
                      >
                        <PictureInPicture2 className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setTheater((t) => !t)}
                      className={cn(
                        "inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 hover:bg-white/10",
                        theater && "text-[#7DD3FC]",
                      )}
                      aria-label="Toggle theater mode"
                    >
                      <Minimize2 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 hover:bg-white/10"
                      aria-label="Fullscreen"
                    >
                      {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Expand className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Non-native top-right theater toggle */}
          {!isNative && (
            <div className="absolute right-3 top-3 z-20">
              <button
                type="button"
                onClick={() => setTheater((t) => !t)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-black/70"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{theater ? "Exit theater" : "Theater mode"}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Source / Server Switcher Bar */}
      <div className={cn("mt-4", theater ? "container-shell" : "")}>
        <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-4 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#71717A]">
                Source
              </p>
              {source?.note && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-[#A1A1AA]">
                  <AlertTriangle className="h-3 w-3" />
                  {source.note}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              If the current server doesn&apos;t load, switch to another.{" "}
              <span className="text-[#71717A]">No pop-ups, no redirects.</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sources.map((s, idx) => (
              <button
                key={s.key}
                type="button"
                onClick={() => handleSourceChange(idx)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all",
                  idx === safeSourceIndex
                    ? "border-[#0EA5E9]/50 bg-[#0EA5E9]/15 text-[#7DD3FC] shadow-[0_0_0_1px_rgba(14,165,233,0.2)]"
                    : "border-white/[0.1] bg-white/[0.03] text-[#D4D4D8] hover:border-white/[0.2] hover:bg-white/[0.06]",
                )}
              >
                <span
                  className={cn(
                    "inline-block h-1.5 w-1.5 rounded-full",
                    idx === safeSourceIndex ? "bg-[#0EA5E9] shadow-[0_0_8px_rgba(14,165,233,0.9)]" : "bg-[#52525B]",
                  )}
                />
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Playback preferences bar (applies to native / shown as shell controls) */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs text-[#71717A]">
          <span className="inline-flex items-center gap-1.5">
            <Settings className="h-3.5 w-3.5" />
            Quality: <span className="text-[#D4D4D8]">{quality}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Languages className="h-3.5 w-3.5" />
            Audio: <span className="text-[#D4D4D8] uppercase">{audioTrack}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Captions className="h-3.5 w-3.5" />
            Subtitles: <span className="text-[#D4D4D8]">{subtitleTrack === "off" ? "Off" : subtitleTrack.toUpperCase()}</span>
          </span>
          {!isNative && (
            <span className="ml-auto text-[#52525B]">
              Playback controls are provided by the selected source.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
