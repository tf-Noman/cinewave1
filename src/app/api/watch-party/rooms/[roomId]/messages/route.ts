import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { watchPartyMessages, watchPartyParticipants, watchPartyReactions, watchPartyRooms } from "@/db/schema";
import { isValidUuid } from "@/lib/utils";
import { and, eq } from "drizzle-orm";

type RouteParams = Promise<{ roomId: string }>;

export async function POST(request: NextRequest, { params }: { params: RouteParams }) {
  const { roomId } = await params;
  if (!isValidUuid(roomId)) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  try {
    const body = await request.json();
    const { participantId, name, avatarColor, message, kind, emoji } = body as {
      participantId?: string;
      name?: string;
      avatarColor?: string;
      message?: string;
      kind?: "message" | "reaction";
      emoji?: string;
    };

    if (!participantId || !name) {
      return NextResponse.json({ error: "Missing participant info" }, { status: 400 });
    }

    const [room] = await db
      .select({ id: watchPartyRooms.id })
      .from(watchPartyRooms)
      .where(eq(watchPartyRooms.id, roomId))
      .limit(1);

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Touch presence
    await db
      .update(watchPartyParticipants)
      .set({ lastSeenAt: new Date(), name: name.slice(0, 40) })
      .where(
        and(
          eq(watchPartyParticipants.roomId, roomId),
          eq(watchPartyParticipants.participantId, participantId),
        ),
      );

    if (kind === "reaction") {
      const reactionEmoji = (emoji || message || "🔥").slice(0, 8);
      const [reaction] = await db
        .insert(watchPartyReactions)
        .values({
          roomId,
          participantName: name.slice(0, 40),
          emoji: reactionEmoji,
        })
        .returning();

      // Also store as a system-ish message for the chat log
      await db.insert(watchPartyMessages).values({
        roomId,
        participantId,
        participantName: name.slice(0, 40),
        avatarColor: avatarColor || "#0EA5E9",
        message: reactionEmoji,
        kind: "reaction",
      });

      return NextResponse.json({ reaction });
    }

    const text = (message || "").trim();
    if (!text) {
      return NextResponse.json({ error: "Message is empty" }, { status: 400 });
    }

    const [msg] = await db
      .insert(watchPartyMessages)
      .values({
        roomId,
        participantId,
        participantName: name.slice(0, 40),
        avatarColor: avatarColor || "#0EA5E9",
        message: text.slice(0, 500),
        kind: "message",
      })
      .returning();

    return NextResponse.json({ message: msg });
  } catch (error) {
    console.error("Message error:", error);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
