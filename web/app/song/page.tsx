import { Suspense } from "react";
import Link from "next/link";
import { SongSearch } from "@/components/SongSearch";
import { fetchSong } from "@/lib/server";
import { artistName, mmss, pct } from "@/lib/format";
import { artistPath, songPath } from "@/lib/slug";
import type { SongPayload } from "@/lib/types";

// The shelf is read from the API and refreshed hourly.
export const revalidate = 3600;

/** The shelf: classics and 2026's biggest acts, each with the figure that makes it worth opening. */
const SHELF: [string, string][] = [
  ["Queen", "Bohemian Rhapsody"],
  ["Michael Jackson", "Thriller"],
  ["Kendrick Lamar", "HUMBLE."],
  ["The Weeknd", "Blinding Lights"],
  ["Billie Eilish", "bad guy"],
  ["Taylor Swift", "Anti-Hero"],
  ["Drake", "God's Plan"],
  ["Eminem", "Lose Yourself"],
  ["Bad Bunny", "DtMF"],
  ["Bad Bunny", "Tití Me Preguntó"],
  ["Sabrina Carpenter", "Espresso"],
  ["Adele", "Hello"],
];

async function load(artist: string, title: string): Promise<SongPayload | null> {
  try {
    return await Promise.race([
      fetchSong(artist, title),
      new Promise<null>((r) => setTimeout(() => r(null), 7000)),
    ]);
  } catch {
    return null;
  }
}

/** The one thing about a song a reader would quote. */
function hookOf(s: SongPayload): { value: string; label: string } {
  const r = s.reading!;
  if (r.first != null && r.first >= 20) return { value: mmss(r.first), label: "before the first word" };
  if (r.top_line_n && r.top_line_n >= 4) return { value: `×${r.top_line_n}`, label: "one line comes back" };
  if (r.wpm && r.wpm >= 150) return { value: String(Math.round(r.wpm)), label: "words a minute" };
  if (r.rep <= 0.1) return { value: pct(r.rep), label: "of lines repeated" };
  return { value: r.uniq.toLocaleString("en-GB"), label: "different words" };
}

/** Each line as a bar, as tall as its word count: the song's shape at a glance. */
function Shape({ words }: { words: number[] }) {
  const max = Math.max(...words, 1);
  const w = 100 / words.length;
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="w-full h-10 text-ink-soft group-hover:text-accent transition-colors" aria-hidden="true">
      {words.map((n, i) => (
        <rect key={i} x={i * w + w * 0.15} width={w * 0.7} y={28 - (n / max) * 28} height={(n / max) * 28} fill="currentColor" />
      ))}
    </svg>
  );
}

async function Shelf() {
  const songs = (await Promise.all(SHELF.map(([a, t]) => load(a, t)))).filter(
    (s): s is SongPayload => !!s && !!s.reading,
  );
  if (!songs.length) return null;
  return (
    <section className="mt-16 sm:mt-24" aria-labelledby="shelf">
      <div className="flex items-baseline justify-between border-b border-rule-strong pb-3">
        <h2 id="shelf" className="display text-3xl sm:text-4xl">The shelf</h2>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 border-l border-rule">
        {songs.map((s) => {
          const r = s.reading!;
          const h = hookOf(s);
          return (
            <Link key={s.slug.title} href={songPath(s.artist, s.title)} prefetch={false}
              className="group border-r border-b border-rule p-5 sm:p-6 flex flex-col gap-4 hover:bg-paper-soft transition-colors">
              <div>
                <p className="smallcaps">{artistName(s.artist)}{s.year ? ` · ${s.year}` : ""}</p>
                <p className="display text-2xl sm:text-[1.7rem] leading-tight mt-1 group-hover:text-accent transition-colors">{s.title}</p>
              </div>
              {r.line_words && r.line_words.length > 4 && <Shape words={r.line_words} />}
              <div className="flex items-end justify-between gap-4 mt-auto">
                <div>
                  <p className="figure text-4xl leading-none text-accent">{h.value}</p>
                  <p className="text-xs text-ink-mute mt-1">{h.label}</p>
                </div>
                <dl className="text-right text-xs text-ink-mute leading-relaxed">
                  <div><dt className="inline">words </dt><dd className="inline figure text-ink">{r.wc.toLocaleString("en-GB")}</dd></div>
                  <div><dt className="inline">distinct </dt><dd className="inline figure text-ink">{r.uniq.toLocaleString("en-GB")}</dd></div>
                  <div><dt className="inline">repeated </dt><dd className="inline figure text-ink">{pct(r.rep)}</dd></div>
                </dl>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}


export default function SongsLanding() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-10 pb-16 sm:pb-20">
      <Suspense fallback={null}>
        <SongSearch />
      </Suspense>


      <Suspense fallback={<p className="mt-16 smallcaps">Setting the shelf…</p>}>
        <Shelf />
      </Suspense>

      <aside className="mt-16 sm:mt-20 grid gap-6 sm:grid-cols-2">
        <Link href="/wrapped" prefetch={false} className="group border-4 border-double border-rule-strong p-6 hover:border-accent transition-colors">
          <p className="smallcaps text-accent">Lyric Wrapped 2026</p>
          <p className="display text-2xl sm:text-3xl mt-2 group-hover:text-accent transition-colors">Your top five artists, in words →</p>
        </Link>
        <Link href={artistPath("Taylor Swift")} prefetch={false} className="group border-4 border-double border-rule-strong p-6 hover:border-accent transition-colors">
          <p className="smallcaps">Artists</p>
          <p className="display text-2xl sm:text-3xl mt-2 group-hover:text-accent transition-colors">Every song, one artist →</p>
        </Link>
      </aside>
    </div>
  );
}
