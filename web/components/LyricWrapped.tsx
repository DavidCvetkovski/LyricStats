"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArtistAutocomplete } from "@/components/ArtistAutocomplete";
import { ShareBar } from "@/components/ShareBar";
import { MusicLinks } from "@/components/MusicLinks";
import { getArtistStats } from "@/lib/api";
import { artistCache } from "@/lib/cache";
import { pct } from "@/lib/format";
import { artistPath } from "@/lib/slug";
import { track } from "@/lib/track";
import type { ArtistPayload } from "@/lib/types";
import { summarise, wrappedNames, wrappedPath, type WrappedSummary } from "@/lib/wrapped";

const EXAMPLE = ["Bad Bunny", "Taylor Swift", "Drake", "The Weeknd", "Billie Eilish"];

async function load(name: string, signal: AbortSignal): Promise<ArtistPayload | null> {
  const hit = artistCache.get(`${name}|500|`);
  if (hit) return hit;
  try {
    return await getArtistStats(name, 500, "", signal);
  } catch {
    return null;
  }
}

/**
 * Lyric Wrapped: the artists a reader played most, read together. Uses only
 * catalogues already on file, so a card is one cheap request per artist.
 */
export function LyricWrapped({ initial }: { initial: string[] }) {
  const [names, setNames] = useState<string[]>(initial.length ? initial : []);
  const [draft, setDraft] = useState("");
  const [summary, setSummary] = useState<WrappedSummary | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [built, setBuilt] = useState<string[]>([]);

  const build = useCallback(async (list: string[]) => {
    if (!list.length) return;
    const ac = new AbortController();
    setLoading(true);
    setMissing([]);
    const results = await Promise.all(list.map((n) => load(n, ac.signal)));
    const found = results.filter((r): r is ArtistPayload => r !== null);
    setMissing(list.filter((_, i) => !results[i]));
    setSummary(summarise(found));
    setBuilt(list.filter((_, i) => results[i]));
    setLoading(false);
    window.history.replaceState(null, "", wrappedPath(list));
    track("wrapped_build", { artists: list.length, found: found.length });
  }, []);

  useEffect(() => {
    if (initial.length) void build(initial);
  }, [initial, build]);

  function add(n: string) {
    const next = wrappedNames([...names, n]);
    setNames(next);
    setDraft("");
  }

  const shareText = summary
    ? `My Lyric Wrapped: ${summary.words.toLocaleString("en-GB")} words across ${summary.songs} songs. ${summary.mostRepetitive.name} repeats themselves most.`
    : "";

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 sm:pt-10 pb-16">
      <header className="border-b border-rule-strong pb-6">
        <p className="smallcaps text-accent mb-2">Lyric Wrapped · 2026</p>
        <h1 className="display" style={{ fontSize: "clamp(2.25rem, 8vw, 4rem)" }}>Your year, in words.</h1>
        <p className="mt-3 font-serif italic text-lg sm:text-xl text-ink-soft max-w-2xl">
          Your streaming recap counted the minutes. Add the artists you played most and we'll count what
          they actually said: who's wordiest, who repeats most, and the word each one keeps coming back to.
        </p>
      </header>

      <section className="mt-8" aria-label="Your artists">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] items-end">
          <label className="block">
            <span className="smallcaps mb-1 block">Add an artist ({names.length}/5)</span>
            <ArtistAutocomplete value={draft} onChange={setDraft} onPick={add} placeholder="Start typing a name" />
          </label>
          <button type="button" className="pill" disabled={!draft.trim() || names.length >= 5}
            onClick={() => add(draft)}>Add</button>
        </div>

        <ul className="mt-4 flex flex-wrap gap-2">
          {names.map((n) => (
            <li key={n} className="border border-rule-strong px-3 py-1 text-sm flex items-center gap-2">
              {n}
              <button type="button" aria-label={`Remove ${n}`} className="text-ink-mute hover:text-accent"
                onClick={() => setNames(names.filter((x) => x !== n))}>×</button>
            </li>
          ))}
          {!names.length && (
            <li className="text-sm text-ink-mute italic">
              No ideas?{" "}
              <button type="button" className="reading-link" onClick={() => { setNames(EXAMPLE); void build(EXAMPLE); }}>
                Try 2026's most-streamed five
              </button>
            </li>
          )}
        </ul>

        <button type="button" className="pill mt-6" disabled={!names.length || loading} onClick={() => build(names)}>
          {loading ? "Reading their catalogues…" : "Make my Lyric Wrapped"}
        </button>
      </section>

      {missing.length > 0 && (
        <p className="mt-6 text-sm text-ink-soft">
          We haven't read {missing.join(", ")} yet.{" "}
          {missing.map((m, i) => (
            <span key={m}>{i > 0 && ", "}<Link className="reading-link" href={artistPath(m)}>open {m}</Link></span>
          ))}{" "}
          once, then come back and they'll join your card.
        </p>
      )}

      {summary && (
        <section className="mt-12 rise" aria-labelledby="wrapped-result">
          <div className="border-4 border-double border-rule-strong p-6 sm:p-10">
            <p id="wrapped-result" className="smallcaps text-accent">My Lyric Wrapped</p>
            <p className="display mt-2" style={{ fontSize: "clamp(2.5rem, 9vw, 5rem)" }}>
              {summary.words.toLocaleString("en-GB")} words
            </p>
            <p className="font-serif italic text-lg text-ink-soft">
              across {summary.songs.toLocaleString("en-GB")} songs by {summary.artists.map((a) => a.name).join(", ")}
            </p>
            <dl className="mt-8 grid gap-6 sm:grid-cols-3">
              {[
                ["Wordiest", summary.wordiest.name, `${summary.wordiest.perSong} words a song`],
                ["Most varied", summary.mostVaried.name, `${pct(summary.mostVaried.variety)} distinct words`],
                ["Repeats most", summary.mostRepetitive.name, `${pct(summary.mostRepetitive.repetition)} of lines repeated`],
              ].map(([k, who, v]) => (
                <div key={k} className="border-t border-rule-strong pt-3">
                  <dt className="smallcaps">{k}</dt>
                  <dd className="display text-3xl mt-1">{who}</dd>
                  <dd className="text-sm text-ink-soft">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-10">
              <p className="smallcaps mb-3">The word each one keeps coming back to</p>
              <ul className="divide-y divide-rule border-t border-b border-rule">
                {summary.artists.map((a) => (
                  <li key={a.name} className="py-3 flex justify-between items-baseline gap-4">
                    <Link href={artistPath(a.name)} className="font-serif text-xl hover:text-accent">{a.name} →</Link>
                    <span className="display text-2xl text-accent">{a.word ? `“${a.word}”` : "…"}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ShareBar className="mt-6" what="wrapped" path={wrappedPath(built)} text={shareText}
            cardPath={`/card/wrapped?${new URLSearchParams(built.map((n) => ["a", n]))}`} />
          <p className="mt-3 text-center text-xs text-ink-mute">
            Figures read each artist's catalogue on LyricStats. <Link href="/methodology" className="reading-link">How we count</Link>.
          </p>
          {summary.artists[0] && <MusicLinks artist={summary.artists[0].name} />}
        </section>
      )}
    </div>
  );
}
