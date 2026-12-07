import type { Metadata } from "next";
import { LyricWrapped } from "@/components/LyricWrapped";
import { wrappedNames } from "@/lib/wrapped";

type Props = { searchParams: Promise<{ a?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const names = wrappedNames((await searchParams).a);
  const card = new URLSearchParams();
  names.forEach((n) => card.append("a", n));
  const title = names.length
    ? `Lyric Wrapped: ${names.join(", ")}`
    : "Lyric Wrapped 2026 · your year in words";
  const description = names.length
    ? `How many words ${names.join(", ")} sang, who repeats themselves most, and the word each one keeps coming back to.`
    : "Pick the artists you played most this year and see their lyrics in numbers: total words, who's wordiest, who repeats most, and each one's word.";
  return {
    title,
    description,
    alternates: { canonical: "/wrapped" },
    openGraph: { title, description, url: "/wrapped", images: [`/card/wrapped?${card.toString()}`] },
    twitter: { card: "summary_large_image", title, description, images: [`/card/wrapped?${card.toString()}`] },
  };
}

export default async function WrappedPage({ searchParams }: Props) {
  const names = wrappedNames((await searchParams).a);
  return <LyricWrapped initial={names} />;
}
