import {
  IMAGE_SIZES,
  MOVIE_GENRES,
  TV_GENRES,
} from "./constants";
import type {
  CastMember,
  Episode,
  Genre,
  MediaDetails,
  MediaSummary,
  MediaType,
  Season,
  SeasonDetails,
  TMDBListResponse,
  Video,
} from "./types";

const TMDB_BASE = "https://api.themoviedb.org/3";

function getToken(): string {
  return (
    process.env.TMDB_ACCESS_TOKEN ||
    process.env.TMDB_API_READ_ACCESS_TOKEN ||
    process.env.TMDB_API_KEY ||
    ""
  );
}

function getAuthHeaders(token: string): HeadersInit {
  if (!token) {
    return { accept: "application/json" };
  }
  // v4 read access tokens are JWTs; v3 keys are shorter. Support both.
  if (token.startsWith("eyJ")) {
    return {
      accept: "application/json",
      Authorization: `Bearer ${token}`,
    };
  }
  // If it's a v3 api key, we'll attach as query param in fetchTMDB.
  return { accept: "application/json" };
}

async function fetchTMDB<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  revalidate: number = 3600,
): Promise<T> {
  const token = getToken();
  if (!token) {
    throw new Error("TMDB API token is not configured (set TMDB_ACCESS_TOKEN)");
  }

  const url = new URL(`${TMDB_BASE}${path}`);
  if (!token.startsWith("eyJ")) {
    url.searchParams.set("api_key", token);
  }
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const res = await fetch(url.toString(), {
    headers: getAuthHeaders(token),
    next: { revalidate },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`TMDB ${path} failed: ${res.status} ${text.slice(0, 200)}`);
  }

  return (await res.json()) as T;
}

interface TMDBMovieRaw {
  id: number;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  genre_ids?: number[];
  genres?: Genre[];
  vote_average?: number;
  vote_count?: number;
  release_date?: string;
  first_air_date?: string;
  original_language?: string;
  popularity?: number;
  adult?: boolean;
  media_type?: string;
  runtime?: number | null;
  tagline?: string | null;
  status?: string;
  homepage?: string | null;
  imdb_id?: string | null;
  seasons?: TMDBSeasonRaw[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  created_by?: { id: number; name: string }[];
}

interface TMDBSeasonRaw {
  id: number;
  name: string;
  overview?: string;
  season_number: number;
  episode_count?: number;
  poster_path?: string | null;
  air_date?: string | null;
}

interface TMDBEpisodeRaw {
  id: number;
  name: string;
  overview?: string;
  episode_number: number;
  season_number: number;
  still_path?: string | null;
  air_date?: string | null;
  runtime?: number | null;
  vote_average?: number;
}

interface TMDBCastRaw {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
  order?: number;
}

interface TMDBVideoRaw {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official?: boolean;
}

function detectMediaType(raw: TMDBMovieRaw, fallback: MediaType): MediaType {
  if (fallback === "anime") return "anime";
  if (raw.media_type === "movie") return "movie";
  if (raw.media_type === "tv") return "tv";
  if (raw.first_air_date && !raw.release_date) return "tv";
  if (raw.name && !raw.title) return "tv";
  return fallback;
}

export function normalizeMedia(raw: TMDBMovieRaw, fallback: MediaType = "movie"): MediaSummary {
  const mediaType = detectMediaType(raw, fallback);
  const isTv = mediaType === "tv" || mediaType === "anime";
  return {
    id: raw.id,
    title: (isTv ? raw.name || raw.title : raw.title || raw.name) || "Untitled",
    originalTitle: isTv ? raw.original_name : raw.original_title,
    overview: raw.overview || "",
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    mediaType,
    genreIds: raw.genre_ids || (raw.genres ? raw.genres.map((g) => g.id) : []),
    voteAverage: raw.vote_average ?? 0,
    voteCount: raw.vote_count ?? 0,
    releaseDate: (isTv ? raw.first_air_date : raw.release_date) || raw.release_date || raw.first_air_date || null,
    originalLanguage: raw.original_language || "en",
    popularity: raw.popularity ?? 0,
    adult: raw.adult,
  };
}

export function normalizeMediaList(
  results: TMDBMovieRaw[] | undefined,
  fallback: MediaType,
): MediaSummary[] {
  return (results || [])
    .filter((r) => r && r.id && (r.poster_path || r.backdrop_path))
    .map((r) => normalizeMedia(r, fallback));
}

export async function getTrending(media: "all" | "movie" | "tv" = "all", window: "day" | "week" = "week"): Promise<MediaSummary[]> {
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>(`/trending/${media}/${window}`);
  return normalizeMediaList(data.results, media === "tv" ? "tv" : "movie");
}

export async function getPopularMovies(page = 1): Promise<TMDBListResponse<MediaSummary>> {
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/movie/popular", { page });
  return { ...data, results: normalizeMediaList(data.results, "movie") };
}

export async function getTopRatedMovies(page = 1): Promise<TMDBListResponse<MediaSummary>> {
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/movie/top_rated", { page });
  return { ...data, results: normalizeMediaList(data.results, "movie") };
}

export async function getNowPlayingMovies(page = 1): Promise<TMDBListResponse<MediaSummary>> {
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/movie/now_playing", { page });
  return { ...data, results: normalizeMediaList(data.results, "movie") };
}

export async function getPopularSeries(page = 1): Promise<TMDBListResponse<MediaSummary>> {
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/tv/popular", { page });
  return { ...data, results: normalizeMediaList(data.results, "tv") };
}

export async function getTopRatedSeries(page = 1): Promise<TMDBListResponse<MediaSummary>> {
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/tv/top_rated", { page });
  return { ...data, results: normalizeMediaList(data.results, "tv") };
}

export async function getOnTheAirSeries(page = 1): Promise<TMDBListResponse<MediaSummary>> {
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/tv/on_the_air", { page });
  return { ...data, results: normalizeMediaList(data.results, "tv") };
}

export async function getAnime(page = 1, sortBy = "popularity.desc"): Promise<TMDBListResponse<MediaSummary>> {
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/discover/tv", {
    page,
    with_genres: "16",
    with_keywords: "210024|222243",
    sort_by: sortBy,
    with_original_language: "ja",
  });
  // Fallback: if keyword filter is too restrictive, do a broader anime query
  if (!data.results || data.results.length === 0) {
    const fallback = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/discover/tv", {
      page,
      with_genres: "16",
      sort_by: sortBy,
      with_original_language: "ja",
    });
    return { ...fallback, results: normalizeMediaList(fallback.results, "anime") };
  }
  return { ...data, results: normalizeMediaList(data.results, "anime") };
}

export async function getTrendingAnime(): Promise<MediaSummary[]> {
  // Combine popular anime with some trending tv and filter
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/discover/tv", {
    with_genres: "16",
    sort_by: "popularity.desc",
    with_original_language: "ja",
    page: 1,
  });
  return normalizeMediaList(data.results, "anime").slice(0, 20);
}

export async function searchMulti(query: string, page = 1): Promise<MediaSummary[]> {
  if (!query.trim()) return [];
  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>("/search/multi", {
    query,
    page,
    include_adult: false,
  });
  return (data.results || [])
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => normalizeMedia(r, r.media_type === "tv" ? "tv" : "movie"))
    .slice(0, 20);
}

export interface DiscoverParams {
  page?: number;
  genre?: string;
  sortBy?: string;
  year?: string;
  language?: string;
  mediaType: "movie" | "tv" | "anime";
}

export async function discoverMedia(params: DiscoverParams): Promise<TMDBListResponse<MediaSummary>> {
  const { mediaType, page = 1, genre, sortBy, year, language } = params;
  const isMovie = mediaType === "movie";
  const endpoint = isMovie ? "/discover/movie" : "/discover/tv";

  const query: Record<string, string | number | boolean | undefined> = {
    page,
    sort_by: sortBy || "popularity.desc",
    include_adult: false,
    include_null_first_air_dates: false,
  };

  if (genre) {
    query.with_genres = genre;
  }
  if (mediaType === "anime") {
    // Anime: animation genre + Japanese language bias
    const existing = query.with_genres ? String(query.with_genres) : "";
    const parts = existing ? existing.split(",") : [];
    if (!parts.includes("16")) parts.push("16");
    query.with_genres = parts.join(",");
    if (!language) {
      query.with_original_language = "ja";
    }
  }
  if (language) {
    query.with_original_language = language;
  }
  if (year) {
    if (isMovie) {
      query.primary_release_year = year;
    } else {
      query.first_air_date_year = year;
    }
  }

  // Vote count floor for top rated sorts to avoid obscure titles
  if (sortBy === "vote_average.desc") {
    query["vote_count.gte"] = isMovie ? 300 : 100;
  }

  const data = await fetchTMDB<TMDBListResponse<TMDBMovieRaw>>(endpoint, query);
  return {
    ...data,
    results: normalizeMediaList(data.results, mediaType),
  };
}

export async function getMovieDetails(id: number): Promise<MediaDetails> {
  const [details, credits, videos, recommendations, similar] = await Promise.all([
    fetchTMDB<TMDBMovieRaw>(`/movie/${id}`, { language: "en-US" }),
    fetchTMDB<{ cast: TMDBCastRaw[] }>(`/movie/${id}/credits`, { language: "en-US" }).catch(() => ({ cast: [] })),
    fetchTMDB<{ results: TMDBVideoRaw[] }>(`/movie/${id}/videos`, { language: "en-US" }).catch(() => ({ results: [] })),
    fetchTMDB<TMDBListResponse<TMDBMovieRaw>>(`/movie/${id}/recommendations`).catch(() => ({ page: 1, results: [], total_pages: 0, total_results: 0 })),
    fetchTMDB<TMDBListResponse<TMDBMovieRaw>>(`/movie/${id}/similar`).catch(() => ({ page: 1, results: [], total_pages: 0, total_results: 0 })),
  ]);

  return mapDetails(details, "movie", credits.cast, videos.results, recommendations.results, similar.results);
}

export async function getTVDetails(id: number, mediaType: "tv" | "anime" = "tv"): Promise<MediaDetails> {
  const [details, credits, videos, recommendations, similar] = await Promise.all([
    fetchTMDB<TMDBMovieRaw>(`/tv/${id}`, { language: "en-US" }),
    fetchTMDB<{ cast: TMDBCastRaw[] }>(`/tv/${id}/credits`, { language: "en-US" }).catch(() => ({ cast: [] })),
    fetchTMDB<{ results: TMDBVideoRaw[] }>(`/tv/${id}/videos`, { language: "en-US" }).catch(() => ({ results: [] })),
    fetchTMDB<TMDBListResponse<TMDBMovieRaw>>(`/tv/${id}/recommendations`).catch(() => ({ page: 1, results: [], total_pages: 0, total_results: 0 })),
    fetchTMDB<TMDBListResponse<TMDBMovieRaw>>(`/tv/${id}/similar`).catch(() => ({ page: 1, results: [], total_pages: 0, total_results: 0 })),
  ]);

  return mapDetails(details, mediaType, credits.cast, videos.results, recommendations.results, similar.results);
}

export async function getSeasonDetails(tvId: number, seasonNumber: number): Promise<SeasonDetails> {
  const data = await fetchTMDB<{
    id: number;
    name: string;
    overview?: string;
    season_number: number;
    episodes?: TMDBEpisodeRaw[];
    poster_path?: string | null;
    air_date?: string | null;
  }>(`/tv/${tvId}/season/${seasonNumber}`, { language: "en-US" });

  const episodes: Episode[] = (data.episodes || []).map((ep) => ({
    id: ep.id,
    name: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview || "",
    episodeNumber: ep.episode_number,
    seasonNumber: ep.season_number,
    stillPath: ep.still_path ?? null,
    airDate: ep.air_date || null,
    runtime: ep.runtime ?? null,
    voteAverage: ep.vote_average ?? 0,
  }));

  return {
    id: data.id,
    name: data.name,
    overview: data.overview || "",
    seasonNumber: data.season_number,
    episodeCount: episodes.length,
    posterPath: data.poster_path ?? null,
    airDate: data.air_date || null,
    episodes,
  };
}

function mapDetails(
  raw: TMDBMovieRaw,
  mediaType: MediaType,
  castRaw: TMDBCastRaw[],
  videosRaw: TMDBVideoRaw[],
  recommendationsRaw: TMDBMovieRaw[],
  similarRaw: TMDBMovieRaw[],
): MediaDetails {
  const base = normalizeMedia(raw, mediaType);
  const genres: Genre[] = raw.genres || [];
  const seasons: Season[] = (raw.seasons || [])
    .filter((s) => s.season_number >= 0)
    .map((s) => ({
      id: s.id,
      name: s.name,
      overview: s.overview || "",
      seasonNumber: s.season_number,
      episodeCount: s.episode_count || 0,
      posterPath: s.poster_path ?? null,
      airDate: s.air_date || null,
    }));

  const cast: CastMember[] = (castRaw || [])
    .slice(0, 20)
    .map((c, i) => ({
      id: c.id,
      name: c.name,
      character: c.character || "",
      profilePath: c.profile_path ?? null,
      order: c.order ?? i,
    }));

  const videos: Video[] = (videosRaw || [])
    .filter((v) => v.site === "YouTube")
    .map((v) => ({
      id: v.id,
      key: v.key,
      name: v.name,
      site: v.site,
      type: v.type,
      official: v.official ?? false,
    }))
    .sort((a, b) => {
      const score = (v: Video) => (v.type === "Trailer" ? 0 : v.type === "Teaser" ? 1 : 2);
      return score(a) - score(b);
    });

  const recommendations = normalizeMediaList(recommendationsRaw, mediaType);
  const similar = normalizeMediaList(similarRaw, mediaType);

  return {
    ...base,
    genres,
    runtime: raw.runtime ?? null,
    tagline: raw.tagline ?? null,
    status: raw.status || "Unknown",
    homepage: raw.homepage ?? null,
    imdbId: raw.imdb_id ?? null,
    seasons: mediaType !== "movie" ? seasons : undefined,
    numberOfSeasons: raw.number_of_seasons,
    numberOfEpisodes: raw.number_of_episodes,
    createdBy: raw.created_by,
    videos,
    cast,
    recommendations,
    similar,
  };
}

export function getImageUrl(
  path: string | null | undefined,
  size: "poster" | "backdrop" | "profile" | "still" = "poster",
  variant: "small" | "medium" | "large" = "medium",
): string | null {
  if (!path) return null;
  if (size === "profile") return `${IMAGE_SIZES.profile}${path}`;
  if (size === "still") return `${IMAGE_SIZES.still}${path}`;
  if (size === "poster") return `${IMAGE_SIZES.poster[variant]}${path}`;
  return `${IMAGE_SIZES.backdrop[variant]}${path}`;
}

export function getMovieGenres(): Genre[] {
  return [...MOVIE_GENRES];
}

export function getTvGenres(): Genre[] {
  return [...TV_GENRES];
}
