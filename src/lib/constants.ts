export const APP_NAME = "Cinewave";
export const APP_TAGLINE = "Watch together. Beautifully.";
export const APP_DESCRIPTION =
  "A modern, ad-free entertainment streaming and watch-party experience. Discover movies, series, anime, and live TV.";

export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export const IMAGE_SIZES = {
  poster: {
    small: `${TMDB_IMAGE_BASE}/w342`,
    medium: `${TMDB_IMAGE_BASE}/w500`,
    large: `${TMDB_IMAGE_BASE}/w780`,
  },
  backdrop: {
    small: `${TMDB_IMAGE_BASE}/w780`,
    medium: `${TMDB_IMAGE_BASE}/w1280`,
    large: `${TMDB_IMAGE_BASE}/original`,
  },
  profile: `${TMDB_IMAGE_BASE}/w185`,
  still: `${TMDB_IMAGE_BASE}/w300`,
} as const;

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/movies", label: "Movies" },
  { href: "/series", label: "Series" },
  { href: "/anime", label: "Anime" },
  { href: "/livetv", label: "Live TV" },
  { href: "/games", label: "Games" },
  { href: "/watch_party", label: "Watch Party" },
] as const;

export const MOVIE_GENRES = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
] as const;

export const TV_GENRES = [
  { id: 10759, name: "Action & Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 10762, name: "Kids" },
  { id: 9648, name: "Mystery" },
  { id: 10763, name: "News" },
  { id: 10764, name: "Reality" },
  { id: 10765, name: "Sci-Fi & Fantasy" },
  { id: 10766, name: "Soap" },
  { id: 10767, name: "Talk" },
  { id: 10768, name: "War & Politics" },
  { id: 37, name: "Western" },
] as const;

export function getGenreName(id: number, type: "movie" | "tv" = "movie"): string {
  const list = type === "movie" ? MOVIE_GENRES : TV_GENRES;
  return list.find((g) => g.id === id)?.name ?? "Unknown";
}

export const AVATAR_COLORS = [
  "#0EA5E9",
  "#8B5CF6",
  "#F43F5E",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
];

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
