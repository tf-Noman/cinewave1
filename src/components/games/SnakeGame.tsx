"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocalStorage } from "@/hooks/useLocalStorage";

type Point = { x: number; y: number };
type Dir = "up" | "down" | "left" | "right";

const GRID = 20;
const CELL = 20;
const SIZE = GRID * CELL;

function randomFood(snake: Point[]): Point {
  let p: Point;
  do {
    p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
  } while (snake.some((s) => s.x === p.x && s.y === p.y));
  return p;
}

export function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useLocalStorage<number>("cinewave_snake_best", 0);
  const [status, setStatus] = useState<"idle" | "running" | "paused" | "over">("idle");
  const [speed, setSpeed] = useState(120);

  const snakeRef = useRef<Point[]>([{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]);
  const dirRef = useRef<Dir>("right");
  const nextDirRef = useRef<Dir>("right");
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const scoreRef = useRef(0);
  const loopRef = useRef<number | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, SIZE, SIZE);
    // background
    ctx.fillStyle = "#0B0B0E";
    ctx.fillRect(0, 0, SIZE, SIZE);

    // grid
    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL + 0.5, 0);
      ctx.lineTo(i * CELL + 0.5, SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL + 0.5);
      ctx.lineTo(SIZE, i * CELL + 0.5);
      ctx.stroke();
    }

    // food
    const food = foodRef.current;
    ctx.fillStyle = "#F43F5E";
    ctx.shadowColor = "#F43F5E";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2 - 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // snake
    const snake = snakeRef.current;
    snake.forEach((seg, i) => {
      const isHead = i === 0;
      ctx.fillStyle = isHead ? "#38BDF8" : "#0EA5E9";
      const pad = isHead ? 2 : 3;
      const radius = isHead ? 5 : 4;
      const x = seg.x * CELL + pad;
      const y = seg.y * CELL + pad;
      const w = CELL - pad * 2;
      const h = CELL - pad * 2;
      roundRect(ctx, x, y, w, h, radius);
      ctx.fill();
    });
  }, []);

  const reset = useCallback(() => {
    snakeRef.current = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dirRef.current = "right";
    nextDirRef.current = "right";
    foodRef.current = randomFood(snakeRef.current);
    scoreRef.current = 0;
    setScore(0);
    setSpeed(120);
    draw();
  }, [draw]);

  const endGame = useCallback(() => {
    setStatus("over");
    if (loopRef.current) window.clearInterval(loopRef.current);
    loopRef.current = null;
    setBest((prev) => Math.max(prev, scoreRef.current));
  }, [setBest]);

  const step = useCallback(() => {
    const snake = snakeRef.current;
    const dir = nextDirRef.current;
    dirRef.current = dir;
    const head = snake[0];
    const delta: Record<Dir, Point> = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    };
    const next: Point = { x: head.x + delta[dir].x, y: head.y + delta[dir].y };

    // wall collision
    if (next.x < 0 || next.x >= GRID || next.y < 0 || next.y >= GRID) {
      endGame();
      return;
    }
    // self collision
    if (snake.some((s) => s.x === next.x && s.y === next.y)) {
      endGame();
      return;
    }

    const newSnake = [next, ...snake];
    if (next.x === foodRef.current.x && next.y === foodRef.current.y) {
      scoreRef.current += 10;
      setScore(scoreRef.current);
      foodRef.current = randomFood(newSnake);
      // speed up a bit
      setSpeed((s) => Math.max(70, s - 2));
    } else {
      newSnake.pop();
    }
    snakeRef.current = newSnake;
    draw();
  }, [draw, endGame]);

  const startLoop = useCallback(() => {
    if (loopRef.current) window.clearInterval(loopRef.current);
    loopRef.current = window.setInterval(() => {
      step();
    }, speed);
  }, [step, speed]);

  useEffect(() => {
    if (status === "running") {
      startLoop();
    }
    return () => {
      if (loopRef.current) {
        window.clearInterval(loopRef.current);
        loopRef.current = null;
      }
    };
  }, [status, speed, startLoop]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const map: Record<string, Dir> = {
        arrowup: "up",
        w: "up",
        arrowdown: "down",
        s: "down",
        arrowleft: "left",
        a: "left",
        arrowright: "right",
        d: "right",
      };
      const next = map[key];
      if (!next) {
        if (key === " " || key === "escape") {
          e.preventDefault();
          setStatus((s) => (s === "running" ? "paused" : s === "paused" ? "running" : s));
        }
        return;
      }
      e.preventDefault();
      const current = dirRef.current;
      const opposite: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
      if (opposite[current] === next) return;
      nextDirRef.current = next;
      if (status === "idle") {
        setStatus("running");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status]);

  const start = () => {
    if (status === "over" || status === "idle") {
      reset();
      setStatus("running");
    } else if (status === "paused") {
      setStatus("running");
    } else {
      setStatus("paused");
    }
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/80 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-white">Neon Snake</p>
          <p className="text-xs text-[#A1A1AA]">Use arrow keys or WASD to move.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs">
            <span className="text-[#71717A]">Score </span>
            <span className="font-semibold tabular-nums text-white">{score}</span>
          </div>
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs">
            <span className="text-[#71717A]">Best </span>
            <span className="font-semibold tabular-nums text-[#0EA5E9]">{best}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-center">
        <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[#0B0B0E]">
          <canvas
            ref={canvasRef}
            width={SIZE}
            height={SIZE}
            className="block h-auto w-full max-w-[400px]"
            style={{ imageRendering: "pixelated" }}
          />
          {status !== "running" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
              <div className="text-center">
                {status === "over" && (
                  <p className="mb-2 text-lg font-bold text-white">Game over</p>
                )}
                {status === "paused" && (
                  <p className="mb-2 text-lg font-bold text-white">Paused</p>
                )}
                {status === "idle" && (
                  <p className="mb-2 text-lg font-bold text-white">Ready?</p>
                )}
                <button
                  type="button"
                  onClick={start}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0EA5E9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#38BDF8]"
                >
                  {status === "paused" ? <Play className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 fill-white" />}
                  {status === "idle" ? "Start" : status === "paused" ? "Resume" : "Play again"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.08]"
          >
            {status === "running" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {status === "running" ? "Pause" : status === "paused" ? "Resume" : "Start"}
          </button>
          <button
            type="button"
            onClick={() => { reset(); setStatus("idle"); }}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.08]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
        <p className="text-[11px] text-[#71717A]">Space to pause</p>
      </div>

      {/* Mobile controls */}
      <div className="mt-4 grid grid-cols-3 gap-2 sm:hidden">
        <div />
        <button type="button" onClick={() => { if (dirRef.current !== "down") nextDirRef.current = "up"; if (status === "idle") setStatus("running"); }} className="h-12 rounded-xl border border-white/[0.1] bg-white/[0.04] text-white active:bg-white/[0.1]">↑</button>
        <div />
        <button type="button" onClick={() => { if (dirRef.current !== "right") nextDirRef.current = "left"; if (status === "idle") setStatus("running"); }} className="h-12 rounded-xl border border-white/[0.1] bg-white/[0.04] text-white active:bg-white/[0.1]">←</button>
        <button type="button" onClick={() => { if (dirRef.current !== "up") nextDirRef.current = "down"; if (status === "idle") setStatus("running"); }} className="h-12 rounded-xl border border-white/[0.1] bg-white/[0.04] text-white active:bg-white/[0.1]">↓</button>
        <button type="button" onClick={() => { if (dirRef.current !== "left") nextDirRef.current = "right"; if (status === "idle") setStatus("running"); }} className="h-12 rounded-xl border border-white/[0.1] bg-white/[0.04] text-white active:bg-white/[0.1]">→</button>
      </div>
    </div>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
