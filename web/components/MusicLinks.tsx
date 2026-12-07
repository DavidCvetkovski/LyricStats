"use client";

import Link from "next/link";
import { artistPath } from "@/lib/slug";
import { outboundLinks } from "@/lib/money";
import { titleCase } from "@/lib/utils";
import { track } from "@/lib/track";

/**
 * Where to listen (and, for an artist, where they play next), as one quiet
 * line. Partner tokens are added in lib/money.ts when configured.
 */
export function MusicLinks({ artist, title, showArtist = false, className = "" }: {
  artist: string; title?: string; showArtist?: boolean; className?: string;
}) {
  const links = outboundLinks(artist, title);
  return (
    <p className={`flex flex-wrap items-baseline gap-x-5 gap-y-2 text-[0.7rem] uppercase tracking-[0.16em] text-ink-mute ${className}`}>
      {links.map((link) => (
        <a key={link.id} href={link.href} target="_blank" rel="noopener noreferrer sponsored"
          className={`hover:text-accent transition-colors ${link.id === "tickets" ? "text-accent" : "text-ink"}`}
          onClick={() => track("outbound_click", { partner: link.id, artist, title: title ?? null })}>
          {link.label} ↗
        </a>
      ))}
      {showArtist && (
        <Link href={artistPath(artist)} prefetch={false} className="text-ink hover:text-accent transition-colors">
          {titleCase(artist)} →
        </Link>
      )}
    </p>
  );
}
