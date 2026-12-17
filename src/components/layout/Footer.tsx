import Link from "next/link";
import { Clapperboard, Heart } from "lucide-react";
import { APP_NAME } from "@/lib/constants";

const footerLinks = [
  {
    title: "Browse",
    links: [
      { label: "Home", href: "/" },
      { label: "Movies", href: "/movies" },
      { label: "Series", href: "/series" },
      { label: "Anime", href: "/anime" },
    ],
  },
  {
    title: "Experience",
    links: [
      { label: "Watch Party", href: "/watch_party" },
      { label: "Live TV", href: "/livetv" },
      { label: "Mini Games", href: "/games" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "My Watchlist", href: "/movies?view=watchlist" },
      { label: "Continue Watching", href: "/#continue-watching" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative border-t border-white/[0.06] bg-[#0B0B0E]">
      <div className="container-shell py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#8B5CF6]">
                <Clapperboard className="h-5 w-5 text-white" />
              </span>
              <span className="text-xl font-extrabold tracking-tight">
                <span className="text-white">Cine</span>
                <span className="text-[#0EA5E9]">wave</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#A1A1AA]">
              A premium, ad-free streaming experience built for people who just want to watch.
              No pop-ups. No clutter. Just cinema.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-[#A1A1AA]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                Ad-free experience
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {footerLinks.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#71717A]">
                  {group.title}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-[#A1A1AA] transition-colors hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-[#71717A] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {APP_NAME}. Built for the love of movies.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <span>Metadata by</span>
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noreferrer noopener"
                className="font-medium text-[#A1A1AA] underline decoration-white/20 underline-offset-2 hover:text-white"
              >
                TMDB
              </a>
            </span>
            <span className="hidden text-white/10 sm:inline">•</span>
            <span className="inline-flex items-center gap-1.5">
              Made with <Heart className="h-3 w-3 text-[#F43F5E]" /> for cinema
            </span>
          </div>
        </div>
        <p className="mt-4 max-w-3xl text-[11px] leading-relaxed text-[#52525B]">
          This product uses the TMDB API but is not endorsed or certified by TMDB. All trademarks
          and copyrights belong to their respective owners. Cinewave does not host any media files.
        </p>
      </div>
    </footer>
  );
}
