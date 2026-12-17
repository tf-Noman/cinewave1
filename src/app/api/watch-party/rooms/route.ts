import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { watchPartyMessages, watchPartyParticipants, watchPartyRooms } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { pickAvatarColor } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rooms = await db
      .select()
      .from(watchPartyRooms)
      .where(eq(watchPartyRooms.isPublic, true))
      .orderBy(desc(watchPartyRooms.createdAt))
      .limit(20);

    // For each room, get participant count (rough - just count rows)
    const roomsWithCounts = await Promise.all(
      rooms.map(async (room) => {
        const participants = await db
          .select()
          .from(watchPartyParticipants)
          .where(eq(watchPartyParticipants.roomId, room.id));
        return {
          ...room,
          participantCount: participants.length,
        };
      }),
    );

    return NextResponse.json({ rooms: roomsWithCounts });
  } catch (error) {
    console.error("List rooms error:", error);
    return NextResponse.json({ rooms: [] }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      hostName,
      hostId,
      mediaType,
      mediaId,
      mediaTitle,
      posterPath,
      backdropPath,
      seasonNumber,
      episodeNumber,
      isPublic,
    } = body as {
      name?: string;
      hostName?: string;
      hostId?: string;
      mediaType?: string;
      mediaId?: number;
      mediaTitle?: string;
      posterPath?: string | null;
      backdropPath?: string | null;
      seasonNumber?: number | null;
      episodeNumber?: number | null;
      isPublic?: boolean;
    };

    if (!hostName || !hostId || !mediaId || !mediaTitle) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const roomName = (name || `${mediaTitle} Watch Party`).slice(0, 80);
    const safeHostName = hostName.slice(0, 40);

    const [room] = await db
      .insert(watchPartyRooms)
      .values({
        name: roomName,
        hostName: safeHostName,
        hostId,
        mediaType: mediaType || "movie",
        mediaId: Number(mediaId),
        mediaTitle: mediaTitle.slice(0, 200),
        posterPath: posterPath || null,
        backdropPath: backdropPath || null,
        seasonNumber: seasonNumber ?? null,
        episodeNumber: episodeNumber ?? null,
        isPublic: typeof isPublic === "boolean" ? isPublic : true,
        isPlaying: false,
        currentTimeSeconds: 0,
        playbackUpdatedAt: new Date(),
      })
      .returning();

    const avatarColor = pickAvatarColor(hostId);

    const [participant] = await db
      .insert(watchPartyParticipants)
      .values({
        roomId: room.id,
        participantId: hostId,
        name: safeHostName,
        avatarColor,
        isHost: true,
        lastSeenAt: new Date(),
      })
      .returning();

    await db.insert(watchPartyMessages).values({
      roomId: room.id,
      participantId: hostId,
      participantName: safeHostName,
      avatarColor,
      message: `${safeHostName} created the room`,
      kind: "system",
    });

    return NextResponse.json({ room, participant });
  } catch (error) {
    console.error("Create room error:", error);
    return NextResponse.json({ error: "Failed to create room" }, { status: 500 });
  }
}
