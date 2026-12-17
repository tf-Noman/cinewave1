import { HeroCarousel } from "@/components/home/HeroCarousel";
import { MediaRow } from "@/components/home/MediaRow";
import { ContinueWatchingRow } from "@/components/home/ContinueWatchingRow";
import { WatchlistRow } from "@/components/home/WatchlistRow";
import {
  getTrending,
  getPopularMovies,
  getTopRatedSeries,
  getTrendingAnime,
  getNowPlayingMovies,
  getTopRatedMovies,
} from "@/lib/tmdb";
import type { MediaSummary } from "@/lib/types";
import Link from "next/link";
import { ArrowRight, Play, Sparkles } from "lucide-react";

export const revalidate = 1800;

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    console.error("Home data fetch failed:", error);
    return fallback;
  }
}

export default async function HomePage() {
  const [
    trending,
    popularMovies,
    topRatedSeries,
    anime,
    nowPlaying,
    topRatedMovies,
  ] = await Promise.all([
    safe(getTrending("all", "week"), [] as MediaSummary[]),
    safe(getPopularMovies(1).then((r) => r.results), [] as MediaSummary[]),
    safe(getTopRatedSeries(1).then((r) => r.results), [] as MediaSummary[]),
    safe(getTrendingAnime(), [] as MediaSummary[]),
    safe(getNowPlayingMovies(1).then((r) => r.results), [] as MediaSummary[]),
    safe(getTopRatedMovies(1).then((r) => r.results), [] as MediaSummary[]),
  ]);

  const heroItems = trending.length > 0 ? trending.slice(0, 6) : popularMovies.slice(0, 6);
  const hasData = heroItems.length > 0 || popularMovies.length > 0 || topRatedSeries.length > 0;

  return (
    <main className="relative">
      {heroItems.length > 0 ? (
        <HeroCarousel items={heroItems} />
      ) : (
        <section className="relative flex min-h-[70vh] items-end overflow-hidden bg-[#09090B] pt-28">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.18),transparent_55%)]" />
          <div className="container-shell relative pb-16">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#0EA5E9]/30 bg-[#0EA5E9]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7DD3FC]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#0EA5E9]" />
              Welcome to Cinewave
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              Your cinema, <span className="text-[#0EA5E9]">reimagined</span>.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#A1A1AA]">
              Discover movies, series, and anime in a beautiful, ad-free interface. 
              { !hasData && " Add your TMDB API token to load live catalog data."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/movies" className="inline-flex items-center gap-2 rounded-xl bg-[#0EA5E9] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(14,165,233,0.35)] transition-all hover:bg-[#38BDF8]">
                <Play className="h-4 w-4 fill-white" />
                Browse Movies
              </Link>
              <Link href="/watch_party" className="inline-flex items-center gap-2 rounded-xl border border-white/[0.14] bg-white/[0.05] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-white/[0.1]">
                Start a Watch Party
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="relative z-10 -mt-6 space-y-8 pb-16 sm:space-y-10 sm:pb-20">
        <ContinueWatchingRow />
        <WatchlistRow />

        <MediaRow
          title="Trending Now"
          subtitle="What everyone is watching this week"
          items={trending}
          href="/movies?sort=popularity.desc"
          size="large"
        />

        <MediaRow
          title="Popular Movies"
          subtitle="Blockbusters and fan favorites"
          items={popularMovies}
          href="/movies"
        />

        <MediaRow
          title="Top Rated Series"
          subtitle="Critically acclaimed shows worth your time"
          items={topRatedSeries}
          href="/series?sort=vote_average.desc"
        />

        {/* Feature banner */}
        <section className="container-shell">
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-r from-[#121216] via-[#14141a] to-[#101018] p-6 sm:p-8 lg:p-10">
            <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#0EA5E9]/15 blur-3xl" />
            <div className="absolute bottom-0 right-1/4 h-32 w-32 rounded-full bg-[#8B5CF6]/15 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C4B5FD]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Watch together
                </div>
                <h2 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Movie night, <span className="text-[#0EA5E9]">synced</span>.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                  Create a watch party, invite your friends, and enjoy perfectly synced playback
                  with live chat and reactions. No extensions. No hassle.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/watch_party"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0EA5E9] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(14,165,233,0.25)] transition-all hover:bg-[#38BDF8]"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Start a Watch Party
                </Link>
                <Link
                  href="/livetv"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-white/[0.08]"
                >
                  Browse Live TV
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <MediaRow
          title="Anime"
          subtitle="Top picks from Japan and beyond"
          items={anime}
          href="/anime"
        />

        <MediaRow
          title="Now Playing"
          subtitle="Fresh in theaters and streaming"
          items={nowPlaying}
          href="/movies?sort=now_playing"
        />

        <MediaRow
          title="All-Time Greats"
          subtitle="The highest rated movies on TMDB"
          items={topRatedMovies}
          href="/movies?sort=vote_average.desc"
        />
      </div>
    </main>
  );
}
