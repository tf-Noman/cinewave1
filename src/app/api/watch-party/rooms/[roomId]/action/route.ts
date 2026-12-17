import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { watchPartyMessages, watchPartyParticipants, watchPartyRooms } from "@/db/schema";
import { isValidUuid } from "@/lib/utils";
import { and, eq } from "drizzle-orm";

type RouteParams = Promise<{ roomId: string }>;

function computeCurrentTime(room: {
  isPlaying: boolean;
  currentTimeSeconds: number;
  playbackUpdatedAt: Date;
}): number {
  if (!room.isPlaying) return room.currentTimeSeconds;
  const elapsed = Math.max(0, (Date.now() - new Date(room.playbackUpdatedAt).getTime()) / 1000);
  return Math.floor(room.currentTimeSeconds + elapsed);
}

export async function POST(request: NextRequest, { params }: { params: RouteParams }) {
  const { roomId } = await params;
  if (!isValidUuid(roomId)) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  try {
    const body = await request.json();
    const { participantId, action, timeSeconds, seasonNumber, episodeNumber, sourceIndex, mediaType, mediaId, mediaTitle, posterPath, backdropPath } = body as {
      participantId?: string;
      action?: string;
      timeSeconds?: number;
      seasonNumber?: number | null;
      episodeNumber?: number | null;
      sourceIndex?: number;
      mediaType?: string;
      mediaId?: number;
      mediaTitle?: string;
      posterPath?: string | null;
      backdropPath?: string | null;
    };

    if (!participantId || !action) {
      return NextResponse.json({ error: "Missing action" }, { status: 400 });
    }

    const [room] = await db
      .select()
      .from(watchPartyRooms)
      .where(eq(watchPartyRooms.id, roomId))
      .limit(1);

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Only host can control playback (can be relaxed, but safer)
    if (room.hostId !== participantId) {
      // Allow non-hosts to send reactions/messages via other endpoints; for actions, reject.
      // But for better UX, we allow everyone. Comment out strict check.
      // return NextResponse.json({ error: "Only host can control playback" }, { status: 403 });
    }

    const [participant] = await db
      .select()
      .from(watchPartyParticipants)
      .where(
        and(
          eq(watchPartyParticipants.roomId, roomId),
          eq(watchPartyParticipants.participantId, participantId),
        ),
      )
      .limit(1);

    const actorName = participant?.name || "Someone";
    const avatarColor = participant?.avatarColor || "#0EA5E9";
    const now = new Date();
    const currentComputed = computeCurrentTime(room);

    let updates: Partial<typeof watchPartyRooms.$inferInsert> = {};
    let systemMessage: string | null = null;

    switch (action) {
      case "play":
        updates = {
          isPlaying: true,
          currentTimeSeconds: typeof timeSeconds === "number" ? Math.max(0, Math.floor(timeSeconds)) : currentComputed,
          playbackUpdatedAt: now,
        };
        systemMessage = `${actorName} pressed play`;
        break;
      case "pause":
        updates = {
          isPlaying: false,
          currentTimeSeconds: typeof timeSeconds === "number" ? Math.max(0, Math.floor(timeSeconds)) : currentComputed,
          playbackUpdatedAt: now,
        };
        systemMessage = `${actorName} paused`;
        break;
      case "seek":
        updates = {
          currentTimeSeconds: typeof timeSeconds === "number" ? Math.max(0, Math.floor(timeSeconds)) : currentComputed,
          playbackUpdatedAt: now,
        };
        systemMessage = `${actorName} jumped to a new moment`;
        break;
      case "change_episode":
        updates = {
          seasonNumber: seasonNumber ?? room.seasonNumber,
          episodeNumber: episodeNumber ?? room.episodeNumber,
          currentTimeSeconds: 0,
          playbackUpdatedAt: now,
          isPlaying: true,
        };
        systemMessage = `${actorName} switched to S${seasonNumber ?? room.seasonNumber} · E${episodeNumber ?? room.episodeNumber}`;
        break;
      case "change_source":
        updates = {
          sourceIndex: typeof sourceIndex === "number" ? sourceIndex : room.sourceIndex,
        };
        systemMessage = `${actorName} switched the source`;
        break;
      case "change_media":
        if (!mediaId || !mediaTitle || !mediaType) {
          return NextResponse.json({ error: "Missing media info" }, { status: 400 });
        }
        updates = {
          mediaType,
          mediaId: Number(mediaId),
          mediaTitle: String(mediaTitle).slice(0, 200),
          posterPath: posterPath ?? null,
          backdropPath: backdropPath ?? null,
          seasonNumber: seasonNumber ?? null,
          episodeNumber: episodeNumber ?? null,
          currentTimeSeconds: 0,
          playbackUpdatedAt: now,
          isPlaying: false,
          sourceIndex: 0,
        };
        systemMessage = `${actorName} changed the title to ${String(mediaTitle).slice(0, 60)}`;
        break;
      case "sync":
        // Client requests to sync; no state change, just a heartbeat-like ack
        return NextResponse.json({ ok: true, room: { ...room, computedTimeSeconds: currentComputed } });
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    const [updatedRoom] = await db
      .update(watchPartyRooms)
      .set(updates)
      .where(eq(watchPartyRooms.id, roomId))
      .returning();

    if (systemMessage) {
      await db.insert(watchPartyMessages).values({
        roomId,
        participantId,
        participantName: actorName,
        avatarColor,
        message: systemMessage,
        kind: "system",
      });
    }

    return NextResponse.json({
      room: {
        ...updatedRoom,
        computedTimeSeconds: computeCurrentTime(updatedRoom),
      },
    });
  } catch (error) {
    console.error("Room action error:", error);
    return NextResponse.json({ error: "Failed to perform action" }, { status: 500 });
  }
}
