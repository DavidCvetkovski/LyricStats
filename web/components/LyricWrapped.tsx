"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArtistAutocomplete } from "@/components/ArtistAutocomplete";
import { ShareBar } from "@/components/ShareBar";
import { getArtistPool, getArtistStats } from "@/lib/api";
import { artistCache } from "@/lib/cache";
import { pct } from "@/lib/format";
import { ticketsUrl } from "@/lib/money";
import { artistPath } from "@/lib/slug";
import { track } from "@/lib/track";
import type { ArtistPayload } from "@/lib/types";
import { summarise, wrappedNames, wrappedPath, type WrappedArtist, type WrappedSummary } from "@/lib/wrapped";

/** Spotify Wrapped 2026's global top ten (Issue 03), then a few more of the year's names. */
const QUICK = [
  "Bad Bunny", "Drake", "Taylor Swift", "The Weeknd", "BTS", "Justin Bieber", "Bruno Mars",
  "Ariana Grande", "Arijit Singh", "Michael Jackson", "SZA", "Kendrick Lamar", "Billie Eilish", "Sabrina Carpenter",
];
const EXAMPLE = ["Bad Bunny", "Taylor Swift", "Drake", "The Weeknd", "Billie Eilish"];
const MAX = 5;

type Status = "reading" | "done" | "missing";

async function load(name: string, signal: AbortSignal): Promise<ArtistPayload | null> {
  const hit = artistCache.get(`${name}|500|`);
  if (hit) return hit;
  // Resolve the name the way the artist page does (typos, "&" vs "and").
  const pool = await getArtistPool(name, 500, false, "", signal);
  const resolved = pool.suggestion || pool.name || name;
  const data = await getArtistStats(resolved, 500, "", signal);
  artistCache.set(`${name}|500|`, data);
  return data;
}

/**
 * Lyric Wrapped: the artists a reader played most, read together, with a
 * card to post. Reads catalogues already on file, one request per artist.
 */
export function LyricWrapped({ initial }: { initial: string[] }) {
  const [names, setNames] = useState<string[]>(initial);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [summary, setSummary] = useState<WrappedSummary | null>(null);
  const [built, setBuilt] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const resultRef = useRef<HTMLElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const build = useCallback(async (list: string[], scroll = true) => {
    if (!list.length) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    setStatus(Object.fromEntries(list.map((n) => [n, "reading" as Status])));
    const results = await Promise.all(
      list.map(async (n) => {
        try {
          const r = await load(n, ac.signal);
          if (!ac.signal.aborted) setStatus((s) => ({ ...s, [n]: "done" }));
          return r;
        } catch {
          if (!ac.signal.aborted) setStatus((s) => ({ ...s, [n]: "missing" }));
          return null;
        }
      }),
    );
    if (ac.signal.aborted) return;
    const found = results.filter((r): r is ArtistPayload => r !== null);
    const ok = list.filter((_, i) => results[i]);
    setSummary(summarise(found));
    setBuilt(ok);
    setLoading(false);
    window.history.replaceState(null, "", wrappedPath(list));
    track("wrapped_build", { artists: list.length, found: found.length });
    if (scroll && found.length) setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }, []);

  useEffect(() => {
    if (initial.length) void build(initial, false);
    return () => abortRef.current?.abort();
  }, [initial, build]);

  function add(n: string) {
    const name = n.trim();
    if (!name) return;
    setNames((cur) => wrappedNames([...cur, name]));
    setDraft("");
  }
  const remove = (n: string) => setNames((cur) => cur.filter((x) => x !== n));
  const full = names.length >= MAX;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12 pb-16 sm:pb-24">
      {/* ── the masthead of the page ─────────────────────────────── */}
      <header className="grid gap-10 lg:grid-cols-[1.25fr_1fr] items-center border-b border-rule-strong pb-10 sm:pb-14">
        <div>
          <p className="smallcaps text-accent mb-3">Lyric Wrapped · 2026 · free, no sign-up</p>
          <h1 className="display text-ink leading-[0.95]" style={{ fontSize: "clamp(2.75rem, 9vw, 5.5rem)" }}>
            Your year,<br />in words.
          </h1>
          <p className="mt-5 font-serif italic text-lg sm:text-xl text-ink-soft max-w-xl leading-relaxed">
            Your recap counted the minutes. Name the five artists you played most and we'll read every song
            they've recorded: who's wordiest, who's fastest, who repeats themselves, and the one word each of
            them can't stop saying.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <a href="#build" className="pill">Make yours ↓</a>
            <button type="button" className="text-sm underline underline-offset-4 decoration-rule-strong hover:text-accent"
              onClick={() => { setNames(EXAMPLE); void build(EXAMPLE); }}>
              or see 2026's biggest five
            </button>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[19rem] hidden sm:block" aria-hidden="true">
          <div className="absolute inset-0 translate-x-4 translate-y-4 rotate-3 border border-rule-strong bg-paper-deep" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/card/wrapped?${new URLSearchParams([...EXAMPLE.map((n) => ["a", n]), ["format", "story"]])}`}
            alt="" className="relative w-full -rotate-2 border border-rule-strong shadow-[0_30px_60px_-30px_rgba(26,22,20,0.45)]" />
        </div>
      </header>

      {/* ── 01 · the five ─────────────────────────────────────────── */}
      <section id="build" className="mt-12 sm:mt-16 scroll-mt-6" aria-labelledby="step-one">
        <StepHead n="01" id="step-one" title="Your five" note="The artists you played most this year." />

        <ol className="mt-6 grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-5">
          {Array.from({ length: MAX }).map((_, i) => {
            const n = names[i];
            const st = n ? status[n] : undefined;
            return (
              <li key={i} className={`min-h-[4.5rem] sm:min-h-[5.5rem] p-3 flex flex-col justify-between border ${n ? "border-rule-strong bg-paper-soft" : "border-dashed border-rule-strong text-ink-mute"}`}>
                <span className="figure text-xs text-ink-mute">{String(i + 1).padStart(2, "0")}</span>
                {n ? (
                  <div className="flex items-end justify-between gap-2">
                    <span className="font-serif text-lg leading-tight">{n}</span>
                    <button type="button" onClick={() => remove(n)} aria-label={`Remove ${n}`}
                      className="text-ink-mute hover:text-accent text-lg leading-none">×</button>
                  </div>
                ) : (
                  <span className="text-sm italic">Empty</span>
                )}
                {st && (
                  <span className={`text-[0.65rem] uppercase tracking-[0.12em] mt-1 ${st === "missing" ? "text-accent" : "text-ink-mute"}`}>
                    {st === "reading" ? "Reading…" : st === "done" ? "✓ Read" : "Not in our catalogue"}
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_auto] items-end">
          <label className="block">
            <span className="smallcaps mb-1 block">{full ? "Five is the limit: remove one to swap" : "Add an artist"}</span>
            <ArtistAutocomplete value={draft} onChange={setDraft} onPick={add} placeholder="Start typing a name" />
          </label>
          <button type="button" className="pill pill-ghost" disabled={!draft.trim() || full} onClick={() => add(draft)}>Add</button>
        </div>

        <div className="mt-5">
          <p className="smallcaps mb-2">Or tap from 2026's most-streamed</p>
          <div className="flex flex-wrap gap-2">
            {QUICK.map((q) => {
              const on = names.includes(q);
              return (
                <button key={q} type="button" disabled={!on && full}
                  onClick={() => (on ? remove(q) : add(q))}
                  className={`px-3 py-1.5 text-sm border transition-colors disabled:opacity-40 ${on ? "border-ink bg-ink text-paper" : "border-rule-strong hover:border-accent hover:text-accent"}`}>
                  {on ? "✓ " : "+ "}{q}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button type="button" className="pill text-base px-6 py-3" disabled={!names.length || loading} onClick={() => build(names)}>
            {loading ? "Reading their catalogues…" : `Make my Lyric Wrapped${names.length ? ` (${names.length})` : ""} →`}
          </button>
          {!names.length && <span className="text-sm text-ink-mute italic">Add at least one artist.</span>}
        </div>
      </section>

      {summary && <Result ref={resultRef} summary={summary} built={built} />}
    </div>
  );
}

function StepHead({ n, id, title, note }: { n: string; id: string; title: string; note: string }) {
  return (
    <div className="flex items-baseline gap-4 border-b border-rule-strong pb-3">
      <span className="figure text-accent text-2xl">{n}</span>
      <h2 id={id} className="display text-3xl sm:text-4xl">{title}</h2>
      <p className="hidden sm:block ml-auto text-sm italic text-ink-mute">{note}</p>
    </div>
  );
}

function Result({ summary, built, ref }: { summary: WrappedSummary; built: string[]; ref: React.Ref<HTMLElement> }) {
  const cardQuery = new URLSearchParams(built.map((n) => ["a", n])).toString();
  const shareText = `My Lyric Wrapped: ${summary.words.toLocaleString("en-GB")} words across ${summary.songs.toLocaleString("en-GB")} songs. ${summary.mostRepetitive.name} repeats themselves most.`;
  const awards: [string, WrappedArtist | null, string][] = [
    ["The wordiest", summary.wordiest, `${summary.wordiest.perSong} words a song`],
    ["The fastest", summary.fastest, summary.fastest?.wpm ? `${summary.fastest.wpm} words a minute` : ""],
    ["The most varied", summary.mostVaried, `${pct(summary.mostVaried.variety)} distinct words`],
    ["Repeats the most", summary.mostRepetitive, `${pct(summary.mostRepetitive.repetition)} of lines repeated`],
  ];

  return (
    <section ref={ref} className="mt-16 sm:mt-24 scroll-mt-6 rise" aria-labelledby="step-two">
      <StepHead n="02" id="step-two" title="Your year in words" note="Read from every song on file for each artist." />

      {/* the headline figure */}
      <div className="mt-8 border-4 border-double border-rule-strong p-6 sm:p-12 text-center">
        <p className="smallcaps text-accent">My Lyric Wrapped · 2026</p>
        <p className="display mt-3 leading-none" style={{ fontSize: "clamp(3rem, 12vw, 7.5rem)" }}>
          {summary.words.toLocaleString("en-GB")}
        </p>
        <p className="display text-2xl sm:text-3xl mt-1">words</p>
        <p className="mt-4 font-serif italic text-lg text-ink-soft max-w-2xl mx-auto">
          across {summary.songs.toLocaleString("en-GB")} songs by {listOf(summary.artists.map((a) => a.name))}.
          {summary.artists.length > 1 && ` That's about ${Math.round(summary.words / 90000) || 1} novel${Math.round(summary.words / 90000) > 1 ? "s" : ""} of lyrics.`}
        </p>
      </div>

      {/* the awards */}
      <div className={`mt-8 grid gap-px bg-rule-strong border border-rule-strong sm:grid-cols-2 ${awards.filter(([, w]) => w).length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {awards.filter(([, who]) => who).map(([k, who, v]) => (
          <div key={k} className="bg-paper p-5 sm:p-6">
            <p className="smallcaps">{k}</p>
            <p className="display text-3xl mt-2 leading-tight">{who!.name}</p>
            <p className="mt-1 text-sm text-accent">{v}</p>
          </div>
        ))}
      </div>

      {/* their words: the point of the page */}
      <div className="mt-14">
        <p className="smallcaps mb-4">The word each one can't stop saying</p>
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {summary.artists.map((a) => (
            <figure key={a.name} className="border-t border-rule-strong pt-4">
              <p className="smallcaps">{a.name}</p>
              <p className="display text-accent mt-1 leading-none break-words" style={{ fontSize: "clamp(2.5rem, 6vw, 3.75rem)" }}>
                {a.word ? `“${a.word}”` : "…"}
              </p>
              {a.wordSongs != null && (
                <p className="mt-2 text-sm text-ink-mute">in {a.wordSongs} of {a.songs.toLocaleString("en-GB")} songs</p>
              )}
              {a.careerLine && (
                <blockquote className="mt-3 font-serif italic text-ink-soft leading-snug">
                  Their most-sung line: “{a.careerLine.line}” <span className="not-italic text-ink-mute text-sm">× {a.careerLine.count}, in {a.careerLine.title}</span>
                </blockquote>
              )}
            </figure>
          ))}
        </div>
      </div>

      {/* the line-up, measured side by side */}
      <div className="mt-14">
        <p className="smallcaps mb-4">The line-up, side by side</p>
        <div className="border-t border-rule-strong">
          <div className="hidden sm:grid grid-cols-[1.3fr_1fr_1fr_1fr_auto] gap-6 py-2 text-[0.65rem] uppercase tracking-[0.14em] text-ink-mute border-b border-rule">
            <span>Artist</span><span>Words a song</span><span>Variety</span><span>Lines repeated</span><span />
          </div>
          {summary.artists.map((a) => (
            <div key={a.name} className="grid grid-cols-1 sm:grid-cols-[1.3fr_1fr_1fr_1fr_auto] gap-x-6 gap-y-2 py-4 border-b border-rule items-center">
              <div>
                <Link href={artistPath(a.name)} prefetch={false} className="font-serif text-xl hover:text-accent">{a.name}</Link>
                <p className="text-xs text-ink-mute">{a.songs.toLocaleString("en-GB")} songs read</p>
              </div>
              <Bar label="Words a song" value={a.perSong} max={Math.max(...summary.artists.map((x) => x.perSong))} text={String(a.perSong)} lead={a === summary.wordiest} />
              <Bar label="Variety" value={a.variety} max={Math.max(...summary.artists.map((x) => x.variety))} text={pct(a.variety)} lead={a === summary.mostVaried} />
              <Bar label="Lines repeated" value={a.repetition} max={Math.max(...summary.artists.map((x) => x.repetition))} text={pct(a.repetition)} lead={a === summary.mostRepetitive} />
              <div className="flex sm:flex-col gap-x-4 gap-y-1 text-[0.68rem] uppercase tracking-[0.12em] sm:text-right">
                <Link href={artistPath(a.name)} prefetch={false} className="hover:text-accent">Open →</Link>
                <a href={ticketsUrl(a.name)} target="_blank" rel="noopener noreferrer sponsored" className="text-accent hover:underline"
                  onClick={() => track("outbound_click", { partner: "tickets", artist: a.name, title: null })}>Tour dates ↗</a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 03 · post it */}
      <div className="mt-16 sm:mt-24">
        <StepHead n="03" id="step-three" title="Post it" note="Story size for Instagram and TikTok, square for the feed." />
        <div className="mt-8 grid gap-10 lg:grid-cols-[auto_1fr] items-start">
          <div className="flex gap-4 justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/card/wrapped?${cardQuery}&format=story`} alt="Your Lyric Wrapped card, story size"
              className="w-40 sm:w-52 border border-rule-strong shadow-[0_24px_48px_-28px_rgba(26,22,20,0.5)]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/card/wrapped?${cardQuery}&format=square`} alt="Your Lyric Wrapped card, square"
              className="w-40 sm:w-52 self-start border border-rule-strong shadow-[0_24px_48px_-28px_rgba(26,22,20,0.5)]" />
          </div>
          <div className="lg:pt-6">
            <p className="display text-3xl leading-tight">Your card is ready.</p>
            <p className="mt-2 text-ink-soft max-w-md">
              Get the card to save it at story or post size, or send the link: it opens on this page with your five
              already read.
            </p>
            <ShareBar className="mt-6" withCard align="start" what="wrapped" path={wrappedPath(built)} text={shareText}
              cardPath={`/card/wrapped?${cardQuery}`} />
            <p className="mt-6 text-xs text-ink-mute">
              Figures read each artist's catalogue on LyricStats. <Link href="/methodology" className="reading-link">How we count</Link>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Bar({ label, value, max, text, lead }: { label: string; value: number; max: number; text: string; lead: boolean }) {
  const w = max > 0 ? Math.max(4, (value / max) * 100) : 0;
  return (
    <div>
      <p className="sm:hidden text-[0.62rem] uppercase tracking-[0.12em] text-ink-mute">{label}</p>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2.5 bg-paper-deep" aria-hidden="true">
          <div className={`h-full ${lead ? "bg-accent" : "bg-ink-soft"}`} style={{ width: `${w}%` }} />
        </div>
        <span className={`figure text-sm tabular-nums w-12 text-right ${lead ? "text-accent" : ""}`}>{text}</span>
      </div>
    </div>
  );
}

function listOf(xs: string[]): string {
  if (xs.length <= 1) return xs.join("");
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
