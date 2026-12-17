import type { Metadata } from "next";
import { WatchPartyRoomView } from "@/components/watch-party/WatchPartyRoomView";

type Params = Promise<{ roomId: string }>;

export const metadata: Metadata = {
  title: "Watch Party Room",
  description: "Join a synchronized watch party on Cinewave.",
};

export default async function WatchPartyRoomPage({
  params,
}: {
  params: Params;
}) {
  const { roomId } = await params;
  return <WatchPartyRoomView roomId={roomId} />;
}
