import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { watchPartyParticipants } from "@/db/schema";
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
    const { participantId } = body as { participantId?: string };
    if (!participantId) {
      return NextResponse.json({ error: "Missing participantId" }, { status: 400 });
    }

    await db
      .update(watchPartyParticipants)
      .set({ lastSeenAt: new Date() })
      .where(
        and(
          eq(watchPartyParticipants.roomId, roomId),
          eq(watchPartyParticipants.participantId, participantId),
        ),
      );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Heartbeat error:", error);
    return NextResponse.json({ error: "Failed to heartbeat" }, { status: 500 });
  }
}
