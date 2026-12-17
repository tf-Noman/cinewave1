import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { watchPartyMessages, watchPartyParticipants, watchPartyRooms } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { pickAvatarColor } from "@/lib/constants";
import { isValidUuid } from "@/lib/utils";

type RouteParams = Promise<{ roomId: string }>;

export async function POST(request: NextRequest, { params }: { params: RouteParams }) {
  const { roomId } = await params;
  if (!isValidUuid(roomId)) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  try {
    const body = await request.json();
    const { participantId, name } = body as { participantId?: string; name?: string };

    if (!participantId || !name) {
      return NextResponse.json({ error: "Missing participant info" }, { status: 400 });
    }

    const [room] = await db
      .select()
      .from(watchPartyRooms)
      .where(eq(watchPartyRooms.id, roomId))
      .limit(1);

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    const safeName = name.slice(0, 40);
    const avatarColor = pickAvatarColor(participantId);

    const existing = await db
      .select()
      .from(watchPartyParticipants)
      .where(
        and(
          eq(watchPartyParticipants.roomId, roomId),
          eq(watchPartyParticipants.participantId, participantId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(watchPartyParticipants)
        .set({ name: safeName, lastSeenAt: new Date(), avatarColor })
        .where(eq(watchPartyParticipants.id, existing[0].id))
        .returning();
      return NextResponse.json({ participant: updated, alreadyJoined: true });
    }

    const [participant] = await db
      .insert(watchPartyParticipants)
      .values({
        roomId,
        participantId,
        name: safeName,
        avatarColor,
        isHost: room.hostId === participantId,
        lastSeenAt: new Date(),
      })
      .returning();

    await db.insert(watchPartyMessages).values({
      roomId,
      participantId,
      participantName: safeName,
      avatarColor,
      message: `${safeName} joined the party`,
      kind: "system",
    });

    return NextResponse.json({ participant, alreadyJoined: false });
  } catch (error) {
    console.error("Join room error:", error);
    return NextResponse.json({ error: "Failed to join room" }, { status: 500 });
  }
}
