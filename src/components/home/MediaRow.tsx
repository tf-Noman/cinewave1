"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { MediaCard } from "@/components/media/MediaCard";
import type { MediaSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MediaRowProps {
  title: string;
  subtitle?: string;
  items: MediaSummary[];
  href?: string;
  size?: "default" | "large";
  showProgressMap?: Record<string, number>;
  onRemoveItem?: (id: number, mediaType: MediaSummary["mediaType"]) => void;
}

export function MediaRow({
  title,
  subtitle,
  items,
  href,
  size = "default",
  showProgressMap,
  onRemoveItem,
}: MediaRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: "left" | "right") => {
    const el = scrollerRef.current;
    if (!el) return;
    const amount = Math.round(el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  if (!items || items.length === 0) return null;

  return (
    <section className="relative py-2">
      <div className="container-shell">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {title}
              </h2>
              {href && (
                <Link
                  href={href}
                  className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/[0.16] hover:text-white sm:inline-flex"
                >
                  See all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            {subtitle && (
              <p className="mt-1 text-sm text-[#A1A1AA]">{subtitle}</p>
            )}
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={() => scrollBy("left")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] text-white transition-all hover:border-white/[0.2] hover:bg-white/[0.08]"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy("right")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] text-white transition-all hover:border-white/[0.2] hover:bg-white/[0.08]"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative">
        {/* Edge fades */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-4 z-10 hidden w-10 bg-gradient-to-r from-[#09090B] to-transparent lg:block" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-4 z-10 hidden w-10 bg-gradient-to-l from-[#09090B] to-transparent lg:block" />

        <div
          ref={scrollerRef}
          className="scrollbar-hide flex gap-4 overflow-x-auto px-4 pb-4 pt-1 sm:px-6 lg:px-10 xl:px-14"
          style={{ scrollSnapType: "x proximity" }}
        >
          {items.map((item, index) => {
            const key = `${item.mediaType}-${item.id}`;
            const progress = showProgressMap?.[key];
            return (
              <div
                key={key}
                style={{ scrollSnapAlign: "start" }}
                className="animate-fade-in"
              >
                <MediaCard
                  item={item}
                  index={index}
                  size={size}
                  showProgress={progress}
                  onRemove={
                    onRemoveItem
                      ? () => onRemoveItem(item.id, item.mediaType)
                      : undefined
                  }
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
