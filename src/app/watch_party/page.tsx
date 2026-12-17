import type { Metadata } from "next";
import { Suspense } from "react";
import { WatchPartyLobby } from "@/components/watch-party/WatchPartyLobby";

export const metadata: Metadata = {
  title: "Watch Party",
  description: "Create or join a synchronized watch party with friends on Cinewave.",
};

export default function WatchPartyPage() {
  return (
    <main className="container-shell pt-28 pb-16 sm:pt-32 sm:pb-20">
      <Suspense fallback={<div className="py-20 text-center text-[#A1A1AA]">Loading watch party...</div>}>
        <WatchPartyLobby />
      </Suspense>
    </main>
  );
}
