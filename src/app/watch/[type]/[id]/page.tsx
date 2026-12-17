import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { WatchView } from "@/components/player/WatchView";
import { getMovieDetails, getTVDetails, getSeasonDetails } from "@/lib/tmdb";
import type { MediaType, SeasonDetails } from "@/lib/types";

type Params = Promise<{ type: string; id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function getParam(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  if (Array.isArray(v)) return v[0] || "";
  return v || "";
}

function normalizeType(type: string): MediaType | null {
  if (type === "movie" || type === "tv" || type === "anime") return type;
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { type, id } = await params;
  const mediaType = normalizeType(type);
  const numId = Number(id);
  if (!mediaType || !Number.isFinite(numId)) return { title: "Not found" };

  try {
    const details =
      mediaType === "movie"
        ? await getMovieDetails(numId)
        : await getTVDetails(numId, mediaType === "anime" ? "anime" : "tv");
    return {
      title: details.title,
      description: details.overview || `Watch ${details.title} on Cinewave.`,
    };
  } catch {
    return { title: "Watch" };
  }
}

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { type, id } = await params;
  const sp = await searchParams;
  const mediaType = normalizeType(type);
  const numId = Number(id);

  if (!mediaType || !Number.isFinite(numId)) {
    notFound();
  }

  let details;
  try {
    details =
      mediaType === "movie"
        ? await getMovieDetails(numId)
        : await getTVDetails(numId, mediaType === "anime" ? "anime" : "tv");
  } catch (error) {
    console.error("Failed to load media details:", error);
    notFound();
  }

  const seasonParam = Number(getParam(sp, "season") || "1");
  const episodeParam = Number(getParam(sp, "episode") || "1");
  const initialSeason = Number.isFinite(seasonParam) && seasonParam > 0 ? seasonParam : 1;
  const initialEpisode = Number.isFinite(episodeParam) && episodeParam > 0 ? episodeParam : 1;

  let initialSeasonDetails: SeasonDetails | null = null;
  if (mediaType !== "movie") {
    // Pick a valid season number (skip specials season 0 by default unless it's the only one)
    const seasons = (details.seasons || []).filter((s) => s.seasonNumber > 0);
    const targetSeason =
      seasons.find((s) => s.seasonNumber === initialSeason)?.seasonNumber ||
      seasons[0]?.seasonNumber ||
      details.seasons?.[0]?.seasonNumber ||
      1;
    try {
      initialSeasonDetails = await getSeasonDetails(numId, targetSeason);
    } catch (error) {
      console.error("Failed to load season details:", error);
    }
  }

  return (
    <main className="pb-16">
      <Suspense fallback={<div className="container-shell pt-32 text-[#A1A1AA]">Loading player...</div>}>
        <WatchView
          details={details}
          initialSeason={initialSeasonDetails?.seasonNumber ?? initialSeason}
          initialEpisode={initialEpisode}
          initialSeasonDetails={initialSeasonDetails}
        />
      </Suspense>
    </main>
  );
}
