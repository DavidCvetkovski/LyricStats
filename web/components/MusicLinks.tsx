"use client";

import Link from "next/link";
import { artistPath } from "@/lib/slug";
import { outboundLinks } from "@/lib/money";
import { titleCase } from "@/lib/utils";
import { track } from "@/lib/track";

/**
 * Where to listen (and, for an artist, where they play next), set as one
 * quiet line of prose. Ordinary outbound links; partner tokens are added in
 * lib/money.ts when configured.
 */
export function MusicLinks({ artist, title, showArtist = false, className = "" }: {
  artist: string; title?: string; showArtist?: boolean; className?: string;
}) {
  const links = outboundLinks(artist, title);
  const listen = links.filter((l) => l.id !== "tickets");
  const tickets = links.find((l) => l.id === "tickets");
  const out = (link: (typeof links)[number]) => (
    <a key={link.id} href={link.href} target="_blank" rel="noopener noreferrer sponsored" className="reading-link text-ink"
      onClick={() => track("outbound_click", { partner: link.id, artist, title: title ?? null })}>
      {link.label}
    </a>
  );
  return (
    <p className={`font-serif italic text-ink-soft ${className}`}>
      {title ? "Hear it" : "Listen"} on{" "}
      {listen.map((link, i) => (
        <span key={link.id}>
          {i > 0 && (i === listen.length - 1 ? " or " : ", ")}
          {out(link)}
        </span>
      ))}
      .
      {tickets && <> Or catch them live: <span className="not-italic">{out({ ...tickets, label: "tour dates ↗" })}</span>.</>}
      {showArtist && (
        <> More from{" "}
          <Link href={artistPath(artist)} prefetch={false} className="reading-link text-ink">{titleCase(artist)}</Link>: the whole catalogue in numbers.
        </>
      )}
    </p>
  );
}
