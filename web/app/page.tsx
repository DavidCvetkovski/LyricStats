import type { Metadata } from "next";
import { ArtistExplorer } from "@/components/ArtistExplorer";
import { artistName } from "@/lib/format";

// The front page is the artist explorer. The journal lives at /issues.
type Props = { searchParams: Promise<{ name?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const raw = (await searchParams).name;
  const name = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 80);
  if (!name) return { alternates: { canonical: "/" } };
  // A shared artist link previews as that artist's card, and each artist
  // is its own page to search engines rather than a copy of the front page.
  const shown = artistName(name);
  const title = `${shown} lyrics in numbers: vocabulary, repetition and most-used words`;
  const description = `Read ${shown}'s whole catalogue as numbers: words per song, lexical variety, how often lines repeat, and the words ${shown} keeps coming back to.`;
  const card = `/card/artist?${new URLSearchParams({ name })}`;
  const url = `/?${new URLSearchParams({ name })}`;
  return {
    title: { absolute: `${shown} · lyric stats · LyricStats` },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [card] },
    twitter: { card: "summary_large_image", title, description, images: [card] },
  };
}

export default function FrontPage() {
  return <ArtistExplorer />;
}
