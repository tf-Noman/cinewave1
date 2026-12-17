import type { Metadata } from "next";
import { GamesHub } from "@/components/games/GamesHub";

export const metadata: Metadata = {
  title: "Games",
  description: "Play lightweight mini-games on Cinewave while you wait for your watch party.",
};

export default function GamesPage() {
  return (
    <main className="container-shell pt-28 pb-16 sm:pt-32 sm:pb-20">
      <GamesHub />
    </main>
  );
}
