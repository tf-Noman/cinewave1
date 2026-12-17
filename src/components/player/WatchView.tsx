"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  Calendar,
  ChevronLeft,
  Clock,
  Copy,
  ExternalLink,
  Play,
  Share2,
  Star,
  Users,
} from "lucide-react";
import { PlayerShell, type PlayerSource } from "./PlayerShell";
import { EpisodeDrawer } from "./EpisodeDrawer";
import { MediaRow } from "@/components/home/MediaRow";
import type { MediaDetails, SeasonDetails } from "@/lib/types";
import { cn, formatRating, formatRuntime, formatYear } from "@/lib/utils";
import { useWatchlist } from "@/hooks/useWatchlist";
import { useContinueWatching } from "@/hooks/useContinueWatching";

interface WatchViewProps {
  details: MediaDetails;
  initialSeason: number;
  initialEpisode: number;
  initialSeasonDetails: SeasonDetails | null;
}

export function WatchView({
  details,
  initialSeason,
  initialEpisode,
  initialSeasonDetails,
}: WatchViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const { upsert } = useContinueWatching();

  const [season, setSeason] = useState(initialSeason);
  const [episode, setEpisode] = useState(initialEpisode);
  const [seasonDetails, setSeasonDetails] = useState<SeasonDetails | null>(initialSeasonDetails);
  const [loadingSeason, setLoadingSeason] = useState(false);
  const [copied, setCopied] = useState(false);

  const isSeries = details.mediaType !== "movie";
  const inList = isInWatchlist(details.id, details.mediaType);
  const year = formatYear(details.releaseDate);
  const rating = formatRating(details.voteAverage);

  // Build sources
  const sources: PlayerSource[] = useMemo(() => {
    const list: PlayerSource[] = [];
    const bingeServers = "80,85,81,87,86,95,92,88,82,84,93,94,91";
    if (details.mediaType === "movie") {
      list.push({
        key: "bingeapi",
        label: "Server 1",
        type: "embed",
        url: `https://bingeapi.st/embed/movie/${details.id}?bg=09090b&servers=${bingeServers}`,
      });
      list.push({
        key: "vidsrc-cc",
        label: "Server 2",
        type: "embed",
        url: `https://vidsrc.cc/v2/embed/movie/${details.id}?autoPlay=true`,
      });
      list.push({
        key: "videasy",
        label: "Server 3",
        type: "embed",
        url: `https://player.videasy.net/movie/${details.id}?color=0EA5E9`,
      });
      list.push({
        key: "vidlink",
        label: "Server 4",
        type: "embed",
        url: `https://vidlink.pro/movie/${details.id}?primaryColor=0EA5E9&autoplay=true`,
      });
    } else {
      list.push({
        key: "bingeapi",
        label: "Server 1",
        type: "embed",
        url: `https://bingeapi.st/embed/tv/${details.id}/${season}/${episode}?bg=09090b&servers=${bingeServers}`,
      });
      list.push({
        key: "vidsrc-cc",
        label: "Server 2",
        type: "embed",
        url: `https://vidsrc.cc/v2/embed/tv/${details.id}/${season}/${episode}?autoPlay=true`,
      });
      list.push({
        key: "videasy",
        label: "Server 3",
        type: "embed",
        url: `https://player.videasy.net/tv/${details.id}/${season}/${episode}?color=0EA5E9&nextEpisode=true&autoplayNextEpisode=true`,
      });
      list.push({
        key: "vidlink",
        label: "Server 4",
        type: "embed",
        url: `https://vidlink.pro/tv/${details.id}/${season}/${episode}?primaryColor=0EA5E9&autoplay=true&nextbutton=true`,
      });
    }

    // Trailer (YouTube)
    const trailer = details.videos.find((v) => v.type === "Trailer" && v.site === "YouTube")
      || details.videos.find((v) => v.site === "YouTube");
    if (trailer) {
      list.push({
        key: `yt-${trailer.key}`,
        label: "Trailer",
        type: "youtube",
        url: `https://www.youtube.com/embed/${trailer.key}?autoplay=0&rel=0&modestbranding=1&color=white`,
      });
    }

    // Demo HLS (for demonstrating custom controls)
    list.push({
      key: "demo-hls",
      label: "Demo HLS",
      type: "hls",
      url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
      note: "Sample stream for player demo",
    });

    return list;
  }, [details.id, details.mediaType, details.videos, season, episode]);

  // Continue watching tracking
  useEffect(() => {
    upsert({
      id: details.id,
      mediaType: details.mediaType,
      title: details.title,
      posterPath: details.posterPath,
      backdropPath: details.backdropPath,
      voteAverage: details.voteAverage,
      releaseDate: details.releaseDate,
      progress: 5,
      seasonNumber: isSeries ? season : undefined,
      episodeNumber: isSeries ? episode : undefined,
    });
  }, [details, isSeries, season, episode, upsert]);

  // Sync URL for series
  useEffect(() => {
    if (!isSeries) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("season", String(season));
    params.set("episode", String(episode));
    const next = `${pathname}?${params.toString()}`;
    const current = `${pathname}?${searchParams.toString()}`;
    if (next !== current) {
      router.replace(next, { scroll: false });
    }
  }, [season, episode, isSeries, pathname, router, searchParams]);

  const handleSeasonChange = useCallback(
    async (nextSeason: number) => {
      setSeason(nextSeason);
      setEpisode(1);
      setLoadingSeason(true);
      try {
        const res = await fetch(`/api/tmdb/season?tvId=${details.id}&season=${nextSeason}`);
        if (!res.ok) throw new Error("Failed to load season");
        const data = (await res.json()) as SeasonDetails;
        setSeasonDetails(data);
      } catch (error) {
        console.error(error);
        setSeasonDetails(null);
      } finally {
        setLoadingSeason(false);
      }
    },
    [details.id],
  );

  const handleEpisodeSelect = (epNum: number) => {
    setEpisode(epNum);
    // scroll player into view on mobile
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleShare = async () => {
    try {
      const url = window.location.href;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const watchPartyUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set("mediaType", details.mediaType);
    params.set("mediaId", String(details.id));
    params.set("title", details.title);
    if (details.posterPath) params.set("posterPath", details.posterPath);
    if (details.backdropPath) params.set("backdropPath", details.backdropPath);
    if (isSeries) {
      params.set("season", String(season));
      params.set("episode", String(episode));
    }
    return `/watch_party?${params.toString()}`;
  }, [details, isSeries, season, episode]);

  const currentEpisode = useMemo(() => {
    if (!seasonDetails) return null;
    return seasonDetails.episodes.find((e) => e.episodeNumber === episode) || null;
  }, [seasonDetails, episode]);

  const recommendations = details.recommendations.length > 0 ? details.recommendations : details.similar;

  return (
    <div className="min-h-screen">
      {/* Backdrop header */}
      <div className="relative h-[38vh] min-h-[280px] w-full overflow-hidden sm:h-[46vh]">
        {details.backdropPath ? (
          <Image
            src={`https://image.tmdb.org/t/p/w1280${details.backdropPath}`}
            alt={details.title}
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#121216] to-[#09090B]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/60 to-[#09090B]/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/70 via-transparent to-transparent" />

        <div className="container-shell relative z-10 flex h-full flex-col justify-end pb-6 pt-24">
          <Link
            href={details.mediaType === "movie" ? "/movies" : details.mediaType === "anime" ? "/anime" : "/series"}
            className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/[0.1] bg-black/30 px-3 py-1.5 text-xs font-medium text-[#D4D4D8] backdrop-blur-md transition-colors hover:bg-black/50 hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back to {details.mediaType === "movie" ? "Movies" : details.mediaType === "anime" ? "Anime" : "Series"}
          </Link>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#D4D4D8]">
            <span className="inline-flex items-center rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-1 font-semibold uppercase tracking-[0.14em] text-[#E4E4E7]">
              {details.mediaType === "movie" ? "Movie" : details.mediaType === "anime" ? "Anime" : "Series"}
            </span>
            {details.status && (
              <span className="inline-flex items-center rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-1 text-[#A1A1AA]">
                {details.status}
              </span>
            )}
          </div>

          <h1 className="mt-3 max-w-4xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
            {details.title}
          </h1>

          {details.tagline && (
            <p className="mt-2 max-w-2xl text-sm italic text-[#A1A1AA]">&ldquo;{details.tagline}&rdquo;</p>
          )}
        </div>
      </div>

      <div className="container-shell -mt-2 relative z-10 space-y-8">
        {/* Player */}
        <div className="space-y-3">
          {isSeries && currentEpisode && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-semibold text-white">
                S{season} · E{episode}
              </span>
              <span className="text-[#71717A]">—</span>
              <span className="text-[#D4D4D8]">{currentEpisode.name}</span>
            </div>
          )}

          <PlayerShell
            title={details.title}
            sources={sources}
            initialSourceIndex={0}
            poster={details.backdropPath ? `https://image.tmdb.org/t/p/w1280${details.backdropPath}` : null}
          />
        </div>

        {/* Actions + meta */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.05] px-3 py-2 text-sm font-semibold text-[#FBBF24] tabular-nums">
                <Star className="h-4 w-4 fill-[#FBBF24]" />
                {rating}
                <span className="ml-1 text-xs font-medium text-[#A1A1AA]">/ 10</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm text-[#D4D4D8] tabular-nums">
                <Calendar className="h-4 w-4 text-[#71717A]" />
                {year}
              </span>
              {details.runtime ? (
                <span className="inline-flex items-center gap-1.5 text-sm text-[#D4D4D8] tabular-nums">
                  <Clock className="h-4 w-4 text-[#71717A]" />
                  {formatRuntime(details.runtime)}
                </span>
              ) : null}
              {isSeries && details.numberOfSeasons ? (
                <span className="inline-flex items-center gap-1.5 text-sm text-[#D4D4D8] tabular-nums">
                  {details.numberOfSeasons} Season{details.numberOfSeasons === 1 ? "" : "s"}
                </span>
              ) : null}
              <span className="inline-flex items-center rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#D4D4D8]">
                {(details.originalLanguage || "en").toUpperCase()}
              </span>
              <span className="inline-flex items-center rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-1 text-[11px] font-semibold text-[#D4D4D8]">
                HD
              </span>
            </div>

            {details.genres.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {details.genres.map((g) => (
                  <Link
                    key={g.id}
                    href={`/${details.mediaType === "movie" ? "movies" : details.mediaType === "anime" ? "anime" : "series"}?genre=${g.id}`}
                    className="rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-xs text-[#D4D4D8] transition-colors hover:border-white/[0.2] hover:bg-white/[0.08] hover:text-white"
                  >
                    {g.name}
                  </Link>
                ))}
              </div>
            )}

            <p className="mt-5 max-w-3xl text-sm leading-7 text-[#D4D4D8] sm:text-[15px]">
              {details.overview || "No overview available for this title."}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => toggleWatchlist(details)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all",
                  inList
                    ? "border-[#0EA5E9]/40 bg-[#0EA5E9]/10 text-[#7DD3FC]"
                    : "border-white/[0.12] bg-white/[0.04] text-white hover:bg-white/[0.08]",
                )}
              >
                <Bookmark className={cn("h-4 w-4", inList && "fill-current")} />
                {inList ? "In Watchlist" : "Add to Watchlist"}
              </button>

              <Link
                href={watchPartyUrl}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/[0.08]"
              >
                <Users className="h-4 w-4" />
                Watch Party
              </Link>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/[0.08]"
              >
                {copied ? <Copy className="h-4 w-4 text-[#10B981]" /> : <Share2 className="h-4 w-4" />}
                {copied ? "Link copied" : "Share"}
              </button>

              {details.homepage && (
                <a
                  href={details.homepage}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-2 rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium text-[#A1A1AA] transition-colors hover:text-white"
                >
                  Official site
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Cast */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-[#71717A]">
              Top Cast
            </h3>
            {details.cast.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                {details.cast.slice(0, 6).map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5"
                  >
                    <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-full bg-[#1f1f25]">
                      {person.profilePath ? (
                        <Image
                          src={`https://image.tmdb.org/t/p/w185${person.profilePath}`}
                          alt={person.name}
                          fill
                          className="object-cover"
                          sizes="44px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[#71717A]">
                          {person.name.split(" ").slice(0, 2).map((p) => p[0]).join("")}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{person.name}</p>
                      <p className="truncate text-xs text-[#A1A1AA]">{person.character || "—"}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#71717A]">Cast information not available.</p>
            )}
          </div>
        </div>

        {/* Episode drawer */}
        {isSeries && details.seasons && details.seasons.length > 0 && (
          <EpisodeDrawer
            seasons={details.seasons}
            selectedSeason={season}
            selectedEpisode={episode}
            episodes={seasonDetails?.episodes || []}
            loading={loadingSeason}
            onSeasonChange={handleSeasonChange}
            onEpisodeSelect={handleEpisodeSelect}
          />
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div className="pt-2">
            <MediaRow
              title="More Like This"
              subtitle="Similar titles you might enjoy"
              items={recommendations}
              size="default"
            />
          </div>
        )}
      </div>
    </div>
  );
}
