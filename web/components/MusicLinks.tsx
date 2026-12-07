"use client";

import Link from "next/link";
import { artistPath } from "@/lib/slug";
import { outboundLinks } from "@/lib/money";
import { track } from "@/lib/track";

/**
 * Where to listen (and, for an artist, where they play next). Ordinary
 * outbound links; partner tokens are added in lib/money.ts when configured.
 */
export function MusicLinks({ artist, title, showArtist = false }: {
  artist: string; title?: string; showArtist?: boolean;
}) {
  const links = outboundLinks(artist, title);
  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[0.7rem] uppercase tracking-[0.12em]">
      {showArtist && (
        <Link href={artistPath(artist)} prefetch={false}
          className="text-ink hover:text-accent underline decoration-rule-strong underline-offset-4">
          Explore the artist →
        </Link>
      )}
      <span className="text-ink-mute">Listen on</span>
      {links.map((link) => (
        <a key={link.id} href={link.href} target="_blank" rel="noopener noreferrer sponsored"
          onClick={() => track("outbound_click", { partner: link.id, artist, title: title ?? null })}
          className={`underline underline-offset-4 hover:text-accent ${link.id === "tickets" ? "text-accent decoration-accent" : "text-ink decoration-rule-strong"}`}>
          {link.label} ↗
        </a>
      ))}
    </div>
  );
}
