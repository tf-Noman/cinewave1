import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const watchPartyRooms = pgTable("watch_party_rooms", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  hostName: text("host_name").notNull(),
  hostId: text("host_id").notNull(),
  mediaType: text("media_type").notNull().default("movie"),
  mediaId: integer("media_id").notNull(),
  mediaTitle: text("media_title").notNull(),
  posterPath: text("poster_path"),
  backdropPath: text("backdrop_path"),
  seasonNumber: integer("season_number"),
  episodeNumber: integer("episode_number"),
  sourceIndex: integer("source_index").notNull().default(0),
  isPlaying: boolean("is_playing").notNull().default(false),
  currentTimeSeconds: integer("current_time_seconds").notNull().default(0),
  playbackUpdatedAt: timestamp("playback_updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const watchPartyParticipants = pgTable("watch_party_participants", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id")
    .notNull()
    .references(() => watchPartyRooms.id, { onDelete: "cascade" }),
  participantId: text("participant_id").notNull(),
  name: text("name").notNull(),
  avatarColor: text("avatar_color").notNull(),
  isHost: boolean("is_host").notNull().default(false),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const watchPartyMessages = pgTable("watch_party_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id")
    .notNull()
    .references(() => watchPartyRooms.id, { onDelete: "cascade" }),
  participantId: text("participant_id").notNull(),
  participantName: text("participant_name").notNull(),
  avatarColor: text("avatar_color").notNull(),
  message: text("message").notNull(),
  kind: text("kind").notNull().default("message"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const watchPartyReactions = pgTable("watch_party_reactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id")
    .notNull()
    .references(() => watchPartyRooms.id, { onDelete: "cascade" }),
  participantName: text("participant_name").notNull(),
  emoji: text("emoji").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type WatchPartyRoom = typeof watchPartyRooms.$inferSelect;
export type WatchPartyParticipant = typeof watchPartyParticipants.$inferSelect;
export type WatchPartyMessage = typeof watchPartyMessages.$inferSelect;
export type WatchPartyReaction = typeof watchPartyReactions.$inferSelect;

