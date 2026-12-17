export type MediaType = "movie" | "tv" | "anime";

export interface Genre {
  id: number;
  name: string;
}

export interface MediaSummary {
  id: number;
  title: string;
  originalTitle?: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  mediaType: MediaType;
  genreIds: number[];
  voteAverage: number;
  voteCount: number;
  releaseDate: string | null;
  originalLanguage: string;
  popularity: number;
  adult?: boolean;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
  order: number;
}

export interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface Episode {
  id: number;
  name: string;
  overview: string;
  episodeNumber: number;
  seasonNumber: number;
  stillPath: string | null;
  airDate: string | null;
  runtime: number | null;
  voteAverage: number;
}

export interface Season {
  id: number;
  name: string;
  overview: string;
  seasonNumber: number;
  episodeCount: number;
  posterPath: string | null;
  airDate: string | null;
}

export interface SeasonDetails extends Season {
  episodes: Episode[];
}

export interface MediaDetails extends MediaSummary {
  genres: Genre[];
  runtime: number | null;
  tagline: string | null;
  status: string;
  homepage: string | null;
  imdbId: string | null;
  seasons?: Season[];
  numberOfSeasons?: number;
  numberOfEpisodes?: number;
  createdBy?: { id: number; name: string }[];
  videos: Video[];
  cast: CastMember[];
  recommendations: MediaSummary[];
  similar: MediaSummary[];
}

export interface TMDBListResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface WatchlistItem {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  releaseDate: string | null;
  addedAt: number;
}

export interface ContinueWatchingItem {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  releaseDate: string | null;
  progress: number; // 0-100
  seasonNumber?: number;
  episodeNumber?: number;
  updatedAt: number;
}

export interface WatchPartyRoomState {
  id: string;
  name: string;
  hostName: string;
  hostId: string;
  mediaType: MediaType;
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
  participants: WatchPartyParticipantState[];
}

export interface WatchPartyParticipantState {
  id: string;
  participantId: string;
  name: string;
  avatarColor: string;
  isHost: boolean;
  lastSeenAt: string;
  isActive?: boolean;
}

export interface ChatMessage {
  id: string;
  participantId: string;
  participantName: string;
  avatarColor: string;
  message: string;
  kind: "message" | "system" | "reaction";
  createdAt: string;
}

export interface LiveChannel {
  id: string;
  name: string;
  description: string;
  category: "News" | "Sports" | "Entertainment" | "Music" | "Movies" | "Docs";
  logo: string;
  streamUrl: string;
  poster: string;
  country: string;
  isLive: boolean;
}

export interface EpgProgram {
  id: string;
  channelId: string;
  title: string;
  startTime: string;
  endTime: string;
  category: string;
}
