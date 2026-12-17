"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Clapperboard,
  Film,
  Gamepad2,
  Home,
  Menu,
  MonitorPlay,
  Radio,
  Search,
  Sparkles,
  Tv,
  Users,
  X,
} from "lucide-react";
import { NAV_LINKS, APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/hooks/useDebounce";
import type { MediaSummary } from "@/lib/types";
import Image from "next/image";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  "/": Home,
  "/movies": Film,
  "/series": Tv,
  "/anime": Sparkles,
  "/livetv": Radio,
  "/games": Gamepad2,
  "/watch_party": Users,
};

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setQuery("");
    setResults([]);
    setActiveIndex(-1);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(t);
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => {
          if (v) {
            setQuery("");
            setResults([]);
            setActiveIndex(-1);
          }
          return !v;
        });
      }
      if (e.key === "Escape") {
        closeSearch();
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeSearch]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const q = debouncedQuery.trim();
      if (!q) {
        setResults([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error("search failed");
        const data = (await res.json()) as { results: MediaSummary[] };
        if (!cancelled) {
          setResults(data.results || []);
          setActiveIndex(-1);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const goToResult = useCallback(
    (item: MediaSummary) => {
      const type = item.mediaType === "movie" ? "movie" : "tv";
      // Route anime to tv watch page but keep discovery type context
      closeSearch();
      router.push(`/watch/${type}/${item.id}`);
    },
    [closeSearch, router],
  );

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && results[activeIndex]) {
        goToResult(results[activeIndex]);
      } else if (query.trim()) {
        router.push(`/movies?q=${encodeURIComponent(query.trim())}`);
        closeSearch();
      }
    }
  };

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
          scrolled
            ? "bg-[#09090B]/85 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_4px_30px_rgba(0,0,0,0.35)]"
            : "bg-gradient-to-b from-[#09090B]/90 via-[#09090B]/40 to-transparent",
        )}
      >
        <div className="container-shell flex h-[68px] items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="group flex items-center gap-2.5 text-white"
              aria-label={`${APP_NAME} home`}
            >
              <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#8B5CF6] shadow-[0_0_20px_rgba(14,165,233,0.35)] transition-transform duration-300 group-hover:scale-105">
                <Clapperboard className="h-5 w-5 text-white" />
              </span>
              <span className="text-xl font-extrabold tracking-tight">
                <span className="text-white">Cine</span>
                <span className="text-[#0EA5E9]">wave</span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
              {NAV_LINKS.map((link) => {
                const Icon = iconMap[link.href];
                const active =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "group relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "text-white"
                        : "text-[#A1A1AA] hover:text-white",
                    )}
                  >
                    {Icon && (
                      <Icon
                        className={cn(
                          "h-4 w-4 transition-colors",
                          active ? "text-[#0EA5E9]" : "text-[#71717A] group-hover:text-[#A1A1AA]",
                        )}
                      />
                    )}
                    <span>{link.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-[#0EA5E9]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm text-[#A1A1AA] transition-all hover:border-white/[0.16] hover:bg-white/[0.08] hover:text-white"
              aria-label="Open search"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="ml-2 hidden rounded-md border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-sans text-[10px] text-[#71717A] md:inline">
                ⌘K
              </kbd>
            </button>

            <Link
              href="/watch_party"
              className="hidden items-center gap-2 rounded-xl bg-[#0EA5E9] px-4 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(14,165,233,0.25)] transition-all hover:bg-[#38BDF8] hover:shadow-[0_0_28px_rgba(14,165,233,0.35)] sm:inline-flex"
            >
              <Users className="h-4 w-4" />
              <span>Party</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white transition-colors hover:bg-white/[0.08] lg:hidden"
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="border-t border-white/[0.08] bg-[#09090B]/95 backdrop-blur-xl lg:hidden">
            <nav className="container-shell flex flex-col gap-1 py-4" aria-label="Mobile">
              {NAV_LINKS.map((link) => {
                const Icon = iconMap[link.href];
                const active =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-white/[0.06] text-white"
                        : "text-[#A1A1AA] hover:bg-white/[0.04] hover:text-white",
                    )}
                  >
                    {Icon && <Icon className={cn("h-5 w-5", active ? "text-[#0EA5E9]" : "text-[#71717A]")} />}
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Search modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-[70]">
          <button
            type="button"
            aria-label="Close search"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={closeSearch}
          />
          <div className="relative mx-auto mt-[10vh] w-[min(720px,calc(100%-2rem))] animate-fade-in">
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#121216]/95 shadow-[0_24px_80px_rgba(0,0,0,0.6)] backdrop-blur-xl">
              <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3">
                <Search className="h-5 w-5 flex-shrink-0 text-[#71717A]" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onSearchKeyDown}
                  placeholder="Search movies, series, anime..."
                  className="h-10 w-full bg-transparent text-[15px] text-white placeholder:text-[#71717A] outline-none"
                  aria-label="Search titles"
                  autoComplete="off"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="rounded-md p-1 text-[#71717A] hover:bg-white/[0.06] hover:text-white"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <kbd className="hidden rounded-md border border-white/[0.1] bg-white/[0.04] px-1.5 py-1 font-sans text-[10px] text-[#71717A] sm:inline">
                  ESC
                </kbd>
              </div>

              <div className="max-h-[min(60vh,560px)] overflow-y-auto p-2">
                {loading && (
                  <div className="flex items-center gap-3 px-4 py-8 text-sm text-[#A1A1AA]">
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-[#0EA5E9]" />
                    Searching titles...
                  </div>
                )}

                {!loading && !query.trim() && (
                  <div className="px-4 py-10 text-center">
                    <MonitorPlay className="mx-auto mb-3 h-10 w-10 text-[#3F3F46]" />
                    <p className="text-sm font-medium text-[#D4D4D8]">Find something to watch</p>
                    <p className="mt-1 text-xs text-[#71717A]">
                      Search by title across movies, series, and anime.
                    </p>
                  </div>
                )}

                {!loading && query.trim() && results.length === 0 && (
                  <div className="px-4 py-10 text-center text-sm text-[#A1A1AA]">
                    No results for <span className="text-white">&quot;{query}&quot;</span>
                  </div>
                )}

                {!loading && results.length > 0 && (
                  <ul className="space-y-1">
                    {results.map((item, idx) => {
                      const year = (item.releaseDate || "").slice(0, 4);
                      const typeLabel =
                        item.mediaType === "movie"
                          ? "Movie"
                          : item.mediaType === "anime"
                            ? "Anime"
                            : "Series";
                      return (
                        <li key={`${item.mediaType}-${item.id}`}>
                          <button
                            type="button"
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => goToResult(item)}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                              idx === activeIndex
                                ? "bg-white/[0.08]"
                                : "hover:bg-white/[0.05]",
                            )}
                          >
                            <div className="relative h-16 w-11 flex-shrink-0 overflow-hidden rounded-md bg-white/[0.06]">
                              {item.posterPath ? (
                                <Image
                                  src={`https://image.tmdb.org/t/p/w92${item.posterPath}`}
                                  alt={item.title}
                                  fill
                                  className="object-cover"
                                  sizes="44px"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[#52525B]">
                                  <Film className="h-4 w-4" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-white">
                                {item.title}
                              </p>
                              <div className="mt-1 flex items-center gap-2 text-xs text-[#A1A1AA]">
                                <span className="inline-flex items-center rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#D4D4D8]">
                                  {typeLabel}
                                </span>
                                {year && <span className="tabular-nums">{year}</span>}
                                {item.voteAverage > 0 && (
                                  <span className="tabular-nums text-[#FBBF24]">
                                    ★ {item.voteAverage.toFixed(1)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="hidden text-xs text-[#71717A] sm:inline">
                              Open
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-2.5 text-[11px] text-[#71717A]">
                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline"><kbd className="font-sans">↑↓</kbd> to navigate</span>
                  <span className="hidden sm:inline"><kbd className="font-sans">↵</kbd> to open</span>
                </div>
                <span className="flex items-center gap-1">
                  Powered by <span className="font-semibold text-[#A1A1AA]">TMDB</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
