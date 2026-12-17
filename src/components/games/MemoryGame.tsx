"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocalStorage } from "@/hooks/useLocalStorage";

interface Card {
  id: string;
  emoji: string;
  pairId: number;
}

const EMOJIS = ["🎬", "🍿", "🎥", "🎭", "🎞️", "📽️", "🎧", "⭐"];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeDeck(): Card[] {
  const pairs = EMOJIS.flatMap((emoji, index) => [
    { id: `${index}-a`, emoji, pairId: index },
    { id: `${index}-b`, emoji, pairId: index },
  ]);
  return shuffle(pairs);
}

export function MemoryGame() {
  const [deck, setDeck] = useState<Card[]>(() => makeDeck());
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [best, setBest] = useLocalStorage<number | null>("cinewave_memory_best", null);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const isWon = matched.length === EMOJIS.length;

  const handleFlip = (card: Card) => {
    if (locked) return;
    if (matched.includes(card.pairId)) return;
    if (flipped.includes(card.id)) return;
    if (!running && !isWon) setRunning(true);

    const nextFlipped = [...flipped, card.id];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const first = deck.find((c) => c.id === nextFlipped[0]);
      const second = deck.find((c) => c.id === nextFlipped[1]);
      if (first && second && first.pairId === second.pairId) {
        const nextMatched = [...matched, first.pairId];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === EMOJIS.length) {
          setRunning(false);
          setBest((prev) => (prev === null ? nextMoves : Math.min(prev, nextMoves)));
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 750);
      }
    }
  };

  const reset = () => {
    setDeck(makeDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
    setSeconds(0);
    setRunning(false);
  };

  const timeLabel = useMemo(() => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }, [seconds]);

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/80 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-white">Memory Match</p>
          <p className="text-xs text-[#A1A1AA]">Flip cards and find all the matching pairs.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs">
            <span className="text-[#71717A]">Moves </span>
            <span className="font-semibold tabular-nums text-white">{moves}</span>
          </div>
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs">
            <span className="text-[#71717A]">Time </span>
            <span className="font-semibold tabular-nums text-white">{timeLabel}</span>
          </div>
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs">
            <span className="text-[#71717A]">Best </span>
            <span className="font-semibold tabular-nums text-[#0EA5E9]">{best ?? "—"}</span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
        {deck.map((card) => {
          const isFaceUp = flipped.includes(card.id) || matched.includes(card.pairId);
          const isMatched = matched.includes(card.pairId);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(card)}
              className={cn(
                "relative aspect-square rounded-xl border text-2xl transition-all duration-200 sm:text-3xl",
                isFaceUp
                  ? isMatched
                    ? "border-[#10B981]/40 bg-[#10B981]/10"
                    : "border-[#0EA5E9]/40 bg-[#0EA5E9]/10"
                  : "border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/[0.16]",
              )}
              aria-label={isFaceUp ? card.emoji : "Hidden card"}
            >
              <span className={cn("transition-all duration-200", isFaceUp ? "scale-100 opacity-100" : "scale-75 opacity-0")}>
                {card.emoji}
              </span>
              {!isFaceUp && (
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-[#3F3F46]">
                  ?
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.08]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          New game
        </button>
        {isWon && (
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
            <Trophy className="h-3.5 w-3.5" />
            You won in {moves} moves!
          </span>
        )}
      </div>
    </div>
  );
}
