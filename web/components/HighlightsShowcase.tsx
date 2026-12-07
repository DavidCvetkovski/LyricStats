"use client";

import Link from "next/link";
import type { ArtistStats } from "@/lib/types";
import { songPath } from "@/lib/slug";

type Props = {
  stats: ArtistStats;
  artistName: string;
};

/** Three songs from the edges of the catalogue, side by side; each opens its reading. */
export function HighlightsShowcase({ stats, artistName }: Props) {
  const items = [
    { label: "Shortest song", title: stats.shortest_song?.title, value: `${stats.shortest_song?.words ?? 0} words` },
    {
      label: "Widest vocabulary",
      title: stats.richest_song?.title,
      value: `${stats.richest_song?.ttr ? (stats.richest_song.ttr * 100).toFixed(1) : 0}% variety`,
    },
    { label: "Longest song", title: stats.longest_song?.title, value: `${stats.longest_song?.words ?? 0} words` },
  ].filter((i): i is { label: string; title: string; value: string } => !!i.title);
  if (!items.length) return null;

  return (
    <section className="mt-16 mb-16 sm:mt-20 sm:mb-20 border-y border-rule-strong" aria-label="From the edges of the catalogue">
      <div className={`grid divide-y sm:divide-y-0 sm:divide-x divide-rule ${items.length === 3 ? "sm:grid-cols-3" : items.length === 2 ? "sm:grid-cols-2" : ""}`}>
        {items.map((item) => (
          <Link
            key={item.label}
            href={songPath(artistName, item.title)}
            prefetch={false}
            className="group block px-2 sm:px-6 py-6 sm:py-8 text-center no-underline"
          >
            <span className="smallcaps block mb-2">{item.label}</span>
            <span className="font-serif text-2xl text-ink group-hover:text-accent transition-colors leading-tight block break-words">
              {item.title}
            </span>
            <span className="mt-1 block text-ink-mute tabular-nums italic text-sm">{item.value}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
