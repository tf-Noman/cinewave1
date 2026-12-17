import type { Metadata } from "next";
import { LiveTVView } from "@/components/livetv/LiveTVView";

export const metadata: Metadata = {
  title: "Live TV",
  description: "Watch live TV channels on Cinewave.",
};

export default function LiveTVPage() {
  return (
    <main className="container-shell pt-28 pb-16 sm:pt-32 sm:pb-20">
      <LiveTVView />
    </main>
  );
}
