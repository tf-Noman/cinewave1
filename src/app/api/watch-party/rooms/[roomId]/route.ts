import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { watchPartyMessages, watchPartyParticipants, watchPartyReactions, watchPartyRooms } from "@/db/schema";
import { isValidUuid } from "@/lib/utils";
import { and, asc, desc, eq, gt } from "drizzle-orm";

export const dynamic = "force-dynamic";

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

export async function GET(request: NextRequest, { params }: { params: RouteParams }) {
  const { roomId } = await params;
  if (!isValidUuid(roomId)) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  try {
    const [room] = await db
      .select()
      .from(watchPartyRooms)
      .where(eq(watchPartyRooms.id, roomId))
      .limit(1);

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    const participants = await db
      .select()
      .from(watchPartyParticipants)
      .where(eq(watchPartyParticipants.roomId, roomId))
      .orderBy(asc(watchPartyParticipants.createdAt));

    const messages = await db
      .select()
      .from(watchPartyMessages)
      .where(eq(watchPartyMessages.roomId, roomId))
      .orderBy(desc(watchPartyMessages.createdAt))
      .limit(100);

    const sinceParam = request.nextUrl.searchParams.get("reactionsSince");
    const reactionsSince = sinceParam ? new Date(sinceParam) : new Date(Date.now() - 10_000);
    const reactions = await db
      .select()
      .from(watchPartyReactions)
      .where(
        and(
          eq(watchPartyReactions.roomId, roomId),
          gt(watchPartyReactions.createdAt, reactionsSince),
        ),
      )
      .orderBy(desc(watchPartyReactions.createdAt))
      .limit(20);

    const now = Date.now();
    const participantsWithPresence = participants.map((p) => ({
      ...p,
      isActive: now - new Date(p.lastSeenAt).getTime() < 45_000,
    }));

    return NextResponse.json({
      room: {
        ...room,
        computedTimeSeconds: computeCurrentTime(room),
      },
      participants: participantsWithPresence,
      messages: messages.reverse(),
      reactions,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Get room error:", error);
    return NextResponse.json({ error: "Failed to load room" }, { status: 500 });
  }
}
