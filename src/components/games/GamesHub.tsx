"use client";

import { useState } from "react";
import Link from "next/link";
import { Gamepad2, Grid3X3, Joystick, Sparkles, Worm } from "lucide-react";
import { SnakeGame } from "./SnakeGame";
import { MemoryGame } from "./MemoryGame";
import { cn } from "@/lib/utils";

type GameId = "snake" | "memory";

const GAMES: Array<{
  id: GameId;
  name: string;
  description: string;
  tag: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    id: "snake",
    name: "Neon Snake",
    description: "A classic, reimagined. Chase the glow and beat your high score.",
    tag: "Arcade",
    icon: Worm,
    accent: "#0EA5E9",
  },
  {
    id: "memory",
    name: "Memory Match",
    description: "Flip the cards and find all the matching cinema pairs.",
    tag: "Puzzle",
    icon: Grid3X3,
    accent: "#8B5CF6",
  },
];

export function GamesHub() {
  const [active, setActive] = useState<GameId>("snake");

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C4B5FD]">
            <Sparkles className="h-3.5 w-3.5" />
            Arcade
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Mini-games, <span className="text-[#0EA5E9]">maximum vibes</span>.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
            Kill time while the room fills up. Lightweight, instant, and right in your browser.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-sm text-[#A1A1AA]">
          <Joystick className="h-4 w-4 text-[#0EA5E9]" />
          <span><span className="font-semibold text-white tabular-nums">{GAMES.length}</span> games ready to play</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {GAMES.map((game) => {
          const Icon = game.icon;
          const isActive = game.id === active;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => setActive(game.id)}
              className={cn(
                "group flex items-start gap-4 rounded-2xl border p-4 text-left transition-all sm:p-5",
                isActive
                  ? "border-[#0EA5E9]/35 bg-[#0EA5E9]/[0.06] shadow-[0_0_0_1px_rgba(14,165,233,0.15)]"
                  : "border-white/[0.08] bg-[#121216]/60 hover:border-white/[0.16] hover:bg-[#121216]",
              )}
            >
              <div
                className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: `${game.accent}22`, color: game.accent }}
              >
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-base font-semibold text-white">{game.name}</p>
                  <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-[#A1A1AA]">
                    {game.tag}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#A1A1AA]">{game.description}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div>
          {active === "snake" ? <SnakeGame /> : <MemoryGame />}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0EA5E9]/15 text-[#0EA5E9]">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Waiting for friends?</p>
                <p className="text-xs text-[#A1A1AA]">Start a watch party and invite them while you play.</p>
              </div>
            </div>
            <Link
              href="/watch_party"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.1]"
            >
              Open Watch Party
            </Link>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/70 p-5">
            <p className="text-sm font-semibold text-white">How to play</p>
            {active === "snake" ? (
              <ul className="mt-3 space-y-2 text-sm text-[#A1A1AA]">
                <li className="flex gap-2"><span className="text-[#0EA5E9]">•</span><span>Use <span className="text-white">Arrow keys</span> or <span className="text-white">WASD</span> to move.</span></li>
                <li className="flex gap-2"><span className="text-[#0EA5E9]">•</span><span>Eat the glowing dots to grow and score points.</span></li>
                <li className="flex gap-2"><span className="text-[#0EA5E9]">•</span><span>Don&apos;t hit the walls or yourself.</span></li>
                <li className="flex gap-2"><span className="text-[#0EA5E9]">•</span><span>Press <span className="text-white">Space</span> to pause.</span></li>
              </ul>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-[#A1A1AA]">
                <li className="flex gap-2"><span className="text-[#0EA5E9]">•</span><span>Flip two cards at a time to reveal them.</span></li>
                <li className="flex gap-2"><span className="text-[#0EA5E9]">•</span><span>Match all the pairs to win.</span></li>
                <li className="flex gap-2"><span className="text-[#0EA5E9]">•</span><span>Try to finish in the fewest moves possible.</span></li>
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#121216] to-[#15151a] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#71717A]">Pro tip</p>
            <p className="mt-2 text-sm leading-relaxed text-[#D4D4D8]">
              Games are built right into Cinewave — no downloads, no ads, no pop-ups. Just a quick way to have fun between episodes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
