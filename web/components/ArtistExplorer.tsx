"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  getArtistPool,
  fetchSongById,
  getArtistStats,
  type ArtistProgress,
} from "@/lib/api";
import type { ArtistPayload } from "@/lib/types";
import { StatFigure } from "@/components/StatFigure";
import { WordTable } from "@/components/WordTable";
import { ArtistStory } from "@/components/ArtistStory";
import { HighlightsShowcase } from "@/components/HighlightsShowcase";
import { ProgressLine } from "@/components/ProgressLine";
import { loadLastArtist, saveLastArtist } from "@/lib/lastSearch";
import { friendlyError, type FriendlyError } from "@/lib/errors";
import { ErrorNote } from "@/components/ErrorNote";
import { artistCache } from "@/lib/cache";
import { titleCase } from "@/lib/utils";
import { ArtistAutocomplete } from "@/components/ArtistAutocomplete";
import { MusicLinks } from "@/components/MusicLinks";
import { ShareBar } from "@/components/ShareBar";
import { SupportBox } from "@/components/SupportBox";
import { AdSlot } from "@/components/AdSlot";
import { track } from "@/lib/track";
import { SignatureWords } from "@/components/SignatureWords";
import { spreadStaples, steadySignature } from "@/lib/spread";
import { vocabulary } from "@/lib/filler";
import { artistPath, songPath } from "@/lib/slug";
import { latestIssue } from "@/lib/issues";

/**
 * The artist explorer: the site's front page. Search state lives in the
 * query string (`/?name=…`), so a result can be linked and shared.
 */
export function ArtistExplorer() {
  return (
    <Suspense fallback={null}>
      <ArtistPageInner />
    </Suspense>
  );
}

function ArtistPageInner() {
  const params = useSearchParams();

  const urlName = params.get("name") ?? "";
  const urlMin = Math.max(1, Math.min(500, parseInt(params.get("min") ?? "500") || 500));
  const urlShuffle = params.get("shuffle") ?? "";

  const cached = artistCache.getLast();

  const [name, setName] = useState(() => {
    if (urlName) return urlName;
    if (cached) return cached.key.split("|")[0];
    return "";
  });
  const [recent, setRecent] = useState<string | null>(null);
  // Results scroll into view only after a search the reader just made, never
  // on arriving at a link or coming Back to the page.
  const [scrollToResult, setScrollToResult] = useState(false);
  // Songs-count input removed — we always aggregate the whole catalogue.
  const min = 500;
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<ArtistProgress | null>(null);
  const [error, setError] = useState<FriendlyError | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [data, setData] = useState<ArtistPayload | null>(() => {
    if (cached) {
      const [cacheName, cacheMin, cacheShuffle] = cached.key.split("|");
      if (!urlName || (urlName === cacheName && String(urlMin) === cacheMin && urlShuffle === cacheShuffle)) {
        return cached.data;
      }
    }
    return null;
  });

  const lastKey = useRef<string>(cached ? cached.key : "");
  const abortRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setProgress(null);
  }, []);

  const run = useCallback(async (n: string, m: number, sh: string) => {
    if (!n) return;
    // A cached search must also cancel the previous request, otherwise that
    // older response can overwrite the artist the reader just returned to.
    abortRef.current?.abort();
    abortRef.current = null;
    const key = `${n}|${m}|${sh}`;
    const cachedData = artistCache.get(key);
    if (cachedData) {
      setData(cachedData);
      setLoading(false);
      setProgress(null);
      setError(null);
      setSuggestion(null);
      saveLastArtist({ name: n, min: m, preferCache: true });
      return;
    }
    const ac = new AbortController();
    abortRef.current = ac;
    const { signal } = ac;

    setLoading(true);
    setError(null);
    setProgress(null);
    setData(null);
    setSuggestion(null);
    try {
      // 1. Plan: resolve + sample on Genius. If the cache already holds
      //    enough, to_fetch comes back empty and we skip straight to stats.
      const pool = await getArtistPool(n, m, false, sh, signal);
      if (signal.aborted) return;
      // Typo with no exact match but a close dataset artist → offer it and stop.
      if (pool.suggestion) {
        if (signal.aborted) return;
        setSuggestion(pool.suggestion);
        return;
      }
      const total = pool.to_fetch.length;
      /*
      // LIVE FETCHING DISABLED ON THE FRONTEND
      // We rely exclusively on the database/backend scripts to populate data.
      for (let i = 0; i < total; i++) {
        if (signal.aborted) return;
        const ref = pool.to_fetch[i];
        setProgress({ done: i, total, current: ref.title });
        await fetchSongById(pool.name, ref, signal);
      }
      if (total > 0) setProgress({ done: total, total, current: "done" });
      */
      // 3. Aggregate from the now-populated cache.
      const a = await getArtistStats(pool.name, m, sh, signal);
      if (signal.aborted) return;
      setData(a);
      artistCache.set(key, a);
      setProgress(null);
      saveLastArtist({ name: n, min: m, preferCache: true });
    } catch (err) {
      // A cancel surfaces as an AbortError — that's expected, not a failure.
      if (signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
        return;
      }
      setError(friendlyError(err));
      setData(null);
    } finally {
      if (abortRef.current === ac) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => () => {
    if (abortRef.current) {
      abortRef.current.abort();
      // React may replay mount effects in development. Let the URL effect
      // restart a cancelled initial request instead of treating it as loaded.
      lastKey.current = "";
    }
  }, []);

  useEffect(() => {
    if (urlName) {
      const key = `${urlName}|${urlMin}|${urlShuffle}`;
      if (key === lastKey.current) return;
      lastKey.current = key;
      setName(urlName);
      run(urlName, urlMin, urlShuffle);
      return;
    }
    if (lastKey.current) return;
    // The last artist is offered as a link, not typed into the box: a field
    // that looks filled in reads as an example, and typing appends to it.
    const last = loadLastArtist();
    if (last) setRecent(last.name);
  }, [urlName, urlMin, urlShuffle, run]);

  const examine = useCallback(
    (n: string) => {
      if (!n) return;
      // The page requests the whole catalogue. A stable key lets repeat
      // searches reuse that result instead of creating a new API request.
      const shuffle = "";
      // Mark this key as handled so the URL change below doesn't double-run,
      // then kick the search off directly (don't depend on param reactivity).
      lastKey.current = `${n}|${min}|${shuffle}`;
      window.history.pushState(null, "", artistPath(n));
      setScrollToResult(true);
      run(n, min, shuffle);
    },
    [min, run],
  );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    examine(name);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-10 pb-16 sm:pb-20">
      <header className="border-b border-rule-strong pb-6 sm:pb-8">
        <p className="smallcaps mb-2">The Artist — a whole catalogue at once</p>
        <h1
          className="display text-ink"
          style={{ fontSize: "clamp(2.25rem, 8vw, 4rem)" }}
        >
          A career, in figures.
        </h1>
        <p className="mt-3 font-serif italic text-lg sm:text-xl text-ink-soft max-w-2xl">
          Name an artist and we read their whole catalogue as one text: how many words they
          use, how varied those words are, how much of it is chorus, and the words they keep
          coming back to.
        </p>
      </header>

      <form
        onSubmit={onSubmit}
        className="mt-8 sm:mt-10 grid gap-6 sm:gap-8 sm:grid-cols-[1fr_auto] items-end"
      >
        <label className="block">
          <span className="smallcaps mb-1 block">The Artist</span>
          <ArtistAutocomplete
            value={name}
            onChange={setName}
            onPick={(picked) => {
              setName(picked);
              examine(picked);
            }}
            placeholder="Search any artist"
            autoFocus
          />
        </label>
        <button type="submit" className="pill sm:min-w-[9rem] justify-center" disabled={loading}>
          {loading ? "Reading…" : "Examine →"}
        </button>
      </form>

      {recent && !data && !loading && !name && (
        <p className="mt-4 text-sm text-ink-mute">
          Last time:{" "}
          <button
            type="button"
            onClick={() => { setName(recent); examine(recent); }}
            className="font-serif italic text-base text-ink underline decoration-rule-strong underline-offset-4 hover:text-accent hover:decoration-accent"
          >
            {recent}
          </button>
        </p>
      )}

      {loading && progress && (
        <ProgressLine
          done={progress.done}
          total={progress.total}
          current={progress.current}
          label="Reading"
        />
      )}

      {loading && !progress && (
        <p className="mt-10 font-serif italic text-ink-soft text-lg max-w-2xl mx-auto text-center">
          Loading…
        </p>
      )}

      {loading && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={cancel}
            className="text-[0.72rem] uppercase tracking-[0.18em] text-ink-mute hover:text-accent transition-colors underline decoration-rule-strong underline-offset-4 hover:decoration-accent"
          >
            Cancel
          </button>
        </div>
      )}

      {suggestion && !loading && !data && (
        <p className="mt-10 font-serif text-lg sm:text-xl text-ink-soft text-center">
          No exact match. Did you mean{" "}
          <button
            type="button"
            onClick={() => {
              setName(suggestion);
              setSuggestion(null);
              const shuffle = "";
              lastKey.current = `${suggestion}|${min}|${shuffle}`;
              window.history.pushState(null, "", artistPath(suggestion));
              run(suggestion, min, shuffle);
            }}
            className="italic text-accent underline decoration-rule-strong underline-offset-4 hover:decoration-accent"
          >
            {suggestion}
          </button>
          ?
        </p>
      )}

      {error && (
        <ErrorNote err={error} onRetry={() => run(name, min, "")} />
      )}

      {data && !loading && <ArtistView data={data} autoScroll={scrollToResult} />}

      {!data && !loading && !error && !suggestion && (
        <ArtistStarters />
      )}
    </div>
  );
}

/** Three catalogues to start from when the page opens empty. */
const STARTERS: [string, string][] = [
  ["Kendrick Lamar", "The catalogue behind HUMBLE."],
  ["Queen", "The catalogue behind Bohemian Rhapsody"],
  ["Buba Corelli", "One of the Monsters of Sarajevo, Issue 01"],
];

function ArtistStarters() {
  return (
    <>
      <section className="mt-14 sm:mt-20" aria-labelledby="artist-starters">
        <p id="artist-starters" className="smallcaps mb-5">Or start with one of these</p>
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
          {STARTERS.map(([artist, note]) => (
            <Link
              key={artist}
              href={artistPath(artist)}
              prefetch={false}
              className="group border-t border-rule-strong pt-4 hover:text-accent transition-colors"
            >
              <span className="smallcaps block mb-2">The artist</span>
              <span className="display text-3xl block">{artist} →</span>
              <span className="mt-2 block text-[0.85rem] italic text-ink-mute group-hover:text-ink-soft">
                {note}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <aside className="mt-14 sm:mt-20 border-4 border-double border-rule-strong p-5 sm:p-7">
        <Link href="/wrapped" prefetch={false} className="group flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
          <span>
            <span className="smallcaps text-accent block mb-1">New · Lyric Wrapped 2026</span>
            <span className="display text-2xl sm:text-3xl block group-hover:text-accent transition-colors">
              Your recap counted minutes. Count the words.
            </span>
          </span>
          <span className="pill shrink-0 self-start sm:self-auto">Make yours →</span>
        </Link>
      </aside>

      <aside className="mt-10 border-t border-b border-rule-strong py-5 sm:py-6">
        <Link
          href={latestIssue.href}
          prefetch={false}
          className="group flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8"
        >
          <span className="smallcaps shrink-0">From the journal · Issue {latestIssue.id}</span>
          <span className="font-serif text-xl sm:text-2xl leading-snug group-hover:text-accent transition-colors">
            {latestIssue.title} <span aria-hidden="true">→</span>
          </span>
        </Link>
      </aside>
    </>
  );
}

type SortField = "title" | "words" | "unique" | "variety";
type SortOrder = "asc" | "desc";

function ArtistView({ data, autoScroll }: { data: ArtistPayload; autoScroll: boolean }) {
  const s = data.stats;
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    track("artist_view", { artist: data.name, source: data.source ?? null });
  }, [data.name, data.source]);

  useEffect(() => {
    if (!autoScroll) return;
    const timer = setTimeout(() => {
      if (!containerRef.current) return;
      const element = containerRef.current;
      const targetY = Math.max(0, element.getBoundingClientRect().top + window.scrollY - 24);
      const startY = window.scrollY;
      const distance = targetY - startY;

      if (Math.abs(distance) < 8) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        window.scrollTo(0, targetY);
        return;
      }
      const duration = 1500; // Slower, more gentle duration
      let startTime: number | null = null;

      function step(timestamp: number) {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Ease-in-out Quart (distinct acceleration, fast middle, gentle slow down)
        const eased = progress < 0.5
          ? 8 * Math.pow(progress, 4)
          : 1 - Math.pow(-2 * progress + 2, 4) / 2;

        window.scrollTo(0, startY + distance * eased);

        if (progress < 1) {
          requestAnimationFrame(step);
        }
      }

      requestAnimationFrame(step);
    }, 200);

    return () => clearTimeout(timer);
  }, [data.name, autoScroll]);

  const [searchQuery, setSearchQuery] = useState("");
  // Long catalogues open at their first rows; a search or "show all" opens the rest.
  const [showAll, setShowAll] = useState(false);
  const CATALOGUE_ROWS = 25;
  const [sortField, setSortField] = useState<SortField>("words");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder(field === "title" ? "asc" : "desc");
    }
  };

  function sortValue(song: (typeof data.songs)[0]): string | number {
    switch (sortField) {
      case "title":    return song.title.toLowerCase();
      case "words":    return song.word_count;
      case "unique":   return song.unique_words;
      case "variety":  return song.type_token_ratio;
    }
  }

  const topSongs = [...data.songs]
    .filter((song) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        (song.album?.toLowerCase().includes(q) ?? false)
      );
    })
    .sort((a, b) => {
      const va = sortValue(a);
      const vb = sortValue(b);
      if (va < vb) return sortOrder === "asc" ? -1 : 1;
      if (va > vb) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

  // Only show structure-derived figures when there's real section data.
  // Dataset artists carry it at the payload level (no per-song list to infer
  // from); lyrics-backed artists infer it from the sampled songs.
  const hasSections = data.has_sections ?? data.songs.some((song) => song.has_sections);
  // Dataset aggregates have no per-song catalogue to show.
  const hasCatalogue = data.songs.length > 0;
  // A signature word in a handful of songs gives way to a steadier runner-up.
  const steady = steadySignature(s.signature ?? null, s.song_count);
  const signature = steady?.word ? steady : null;
  // The signature pass keeps the 25 words said most (with how many songs say
  // them, so one refrain can't top the list); older rows only have the stored
  // top twenty, which grammar thins to a handful.
  const staples = s.signature?.staples?.length
    ? vocabulary(spreadStaples(s.signature.staples, s.song_count))
    : vocabulary(s.top_words_no_stop);
  const topStaple = staples[0]?.[0];
  const topStapleSongs = s.signature?.staples?.find(([w]) => w === topStaple)?.[1];

  return (
    <article ref={containerRef} className="mt-16 rise">
      <header className="text-center border-b border-rule-strong pb-12">

        <h1
          className="display text-ink"
          style={{ fontSize: "clamp(3rem, 10vw, 8rem)" }}
        >
          {titleCase(data.name)}
        </h1>
        <p className="mt-5 font-serif italic text-xl text-ink-soft">
          {s.song_count} songs · {s.total_words.toLocaleString()} words ·{" "}
          {s.total_unique_words.toLocaleString()} distinct
        </p>
        <ShareBar
          className="mt-5"
          what="artist"
          path={artistPath(data.name)}
          text={`${titleCase(data.name)}'s lyrics in numbers on LyricStats`}
          cardPath={`/card/artist?${new URLSearchParams({ name: data.name })}`}
        />
        {data.limited && (
          <p className="mt-2 text-[0.72rem] uppercase tracking-[0.18em] text-ink-mute">
            Limited view — this artist isn’t in our dataset, so only{" "}
            {s.song_count} {s.song_count === 1 ? "song was" : "songs were"} found
          </p>
        )}
        {data.source === "cache" && data.cached_total > data.sampled && (
          <p className="mt-2 text-[0.78rem] italic text-ink-mute">
            Read from a sample of {data.sampled} songs out of a catalogue of {data.cached_total}.
          </p>
        )}
        {data.source === "dataset" && data.cached_total > data.sampled && (
          <p className="mt-2 text-[0.78rem] italic text-ink-mute">
            The figures read all {data.cached_total.toLocaleString()} songs; the {data.sampled} longest are listed below.
          </p>
        )}
      </header>


      {(staples.length > 0 || signature) && (
        <section className="mt-12 sm:mt-16 pb-12 sm:pb-16 border-b border-rule-strong">
          {signature && signature.words.length > 0 && (
            <SignatureWords signature={signature} by={titleCase(data.name)} songCount={s.song_count} />
          )}
          {staples.length > 0 && (
            <details className={`group ${signature && signature.words.length > 0 ? "mt-10" : ""}`} open={!signature || signature.words.length === 0}>
              <summary className="cursor-pointer list-none inline-flex items-center gap-2 text-[0.72rem] uppercase tracking-[0.18em] text-ink-mute hover:text-accent transition-colors [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">Show most-used words</span>
                <span className="hidden group-open:inline">Hide most-used words</span>
                <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
              </summary>
              <div className="mt-6 max-w-xl">
                <WordTable title="Most used" rows={staples} motifWord={topStaple} unit="times" />
                <p className="mt-3 text-[0.78rem] italic text-ink-mute">
                  The words said most, whether or not others say them too. Grammar and ad-libs set aside, and
                  words heard in only a song or two
                  {topStaple && topStapleSongs
                    ? `; “${topStaple}” turns up in ${topStapleSongs} of ${s.song_count} songs`
                    : ""}
                  .
                </p>
              </div>
            </details>
          )}
        </section>
      )}


      <ArtistStory
        artistName={data.name}
        stats={s}
        signature={signature}
        withSignatureBox={!(signature && signature.words.length > 0)}
      />

      <HighlightsShowcase stats={s} artistName={data.name} />

      {hasCatalogue && (
      <section className="mt-16 sm:mt-20">
        <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-6 mb-6">
          <h3
            className="display"
            style={{ fontSize: "clamp(1.75rem, 6vw, 2.5rem)" }}
          >
            The Catalogue
          </h3>

          <div className="flex gap-4 items-center w-full sm:w-auto">
            {/* Search Box */}
            <input
              type="text"
              placeholder="Find a song"
              className="field text-sm py-1.5 px-1 max-w-xs flex-1 sm:flex-initial"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            {/* Mobile-only Sort Dropdown */}
            <div className="sm:hidden">
              <select
                value={`${sortField}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split("-") as [SortField, SortOrder];
                  setSortField(field);
                  setSortOrder(order);
                }}
                className="cursor-pointer bg-transparent border-0 border-b border-rule-strong py-1.5 px-1 text-xs smallcaps text-ink font-serif italic outline-none focus:border-accent"
              >
                <option value="words-desc" className="bg-paper text-ink">Words (high to low)</option>
                <option value="words-asc" className="bg-paper text-ink">Words (low to high)</option>
                <option value="unique-desc" className="bg-paper text-ink">Unique (high to low)</option>
                <option value="unique-asc" className="bg-paper text-ink">Unique (low to high)</option>
                <option value="variety-desc" className="bg-paper text-ink">Variety (high to low)</option>
                <option value="variety-asc" className="bg-paper text-ink">Variety (low to high)</option>
                <option value="title-asc" className="bg-paper text-ink">Title (A-Z)</option>
                <option value="title-desc" className="bg-paper text-ink">Title (Z-A)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="border-t border-rule-strong">
          {/* Desktop Table Header */}
          <div className="hidden sm:grid sm:grid-cols-[2.5rem_1fr_auto_auto_auto] gap-x-4 items-baseline border-b border-rule-strong pb-2 pt-4 text-xs smallcaps text-ink-mute mb-2">
            <span className="figure text-left select-none">#</span>
            <button
              type="button"
              onClick={() => handleSort("title")}
              className={`text-left cursor-pointer hover:text-ink transition-colors ${
                sortField === "title" ? "text-accent font-semibold" : ""
              }`}
            >
              Title{" "}
              <span className={sortField === "title" ? "opacity-100" : "opacity-0 select-none"}>
                {sortField === "title" && sortOrder === "desc" ? "↓" : "↑"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleSort("words")}
              className={`text-right cursor-pointer hover:text-ink transition-colors min-w-[3.5rem] ${
                sortField === "words" ? "text-accent font-semibold" : ""
              }`}
            >
              Words{" "}
              <span className={sortField === "words" ? "opacity-100" : "opacity-0 select-none"}>
                {sortField === "words" && sortOrder === "asc" ? "↑" : "↓"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleSort("unique")}
              className={`text-right cursor-pointer hover:text-ink transition-colors min-w-[3.5rem] ${
                sortField === "unique" ? "text-accent font-semibold" : ""
              }`}
            >
              Unique{" "}
              <span className={sortField === "unique" ? "opacity-100" : "opacity-0 select-none"}>
                {sortField === "unique" && sortOrder === "asc" ? "↑" : "↓"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleSort("variety")}
              className={`text-right cursor-pointer hover:text-ink transition-colors min-w-[3.5rem] ${
                sortField === "variety" ? "text-accent font-semibold" : ""
              }`}
            >
              Variety{" "}
              <span className={sortField === "variety" ? "opacity-100" : "opacity-0 select-none"}>
                {sortField === "variety" && sortOrder === "asc" ? "↑" : "↓"}
              </span>
            </button>
          </div>

          {topSongs.length === 0 ? (
            <p className="font-serif italic text-ink-soft text-lg py-8 text-center">
              No matching songs in catalogue.
            </p>
          ) : (
            (showAll || searchQuery.trim() ? topSongs : topSongs.slice(0, CATALOGUE_ROWS)).map((song, i) => (
            <div
              key={`${song.title}#${i}`}
              className="grid grid-cols-[2rem_1fr] sm:grid-cols-[2.5rem_1fr_auto_auto_auto] gap-x-3 sm:gap-x-4 gap-y-2 items-baseline border-b border-rule py-3"
            >
              <span className="figure text-ink-mute tabular-nums text-sm sm:text-base self-start mt-1">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <Link
                  href={songPath(data.name, song.title)}
                  prefetch={false}
                  className="font-serif text-lg sm:text-xl text-ink hover:text-accent transition-colors leading-tight break-words hover:underline decoration-rule underline-offset-4 hover:decoration-accent"
                >
                  {song.title}
                </Link>
                {song.album && (
                  <p className="text-[0.72rem] sm:text-[0.78rem] italic text-ink-mute mt-0.5 break-words">
                    {song.album}
                    {song.year ? ` · ${song.year}` : ""}
                  </p>
                )}
              </div>
              {/* On mobile, the three minis sit below the title spanning both
                  columns; on desktop they slide into their own grid columns. */}
              <div className="col-start-2 sm:col-start-auto flex sm:contents gap-5 sm:gap-0 pt-1 sm:pt-0">
                <Mini label="words" value={song.word_count.toLocaleString()} />
                <Mini label="unique" value={song.unique_words.toLocaleString()} />
                <Mini
                  label="variety"
                  value={`${(song.type_token_ratio * 100).toFixed(0)}%`}
                />
              </div>
            </div>
          )))
        }
        </div>
        {!showAll && !searchQuery.trim() && topSongs.length > CATALOGUE_ROWS && (
          <div className="mt-6 text-center">
            <button type="button" onClick={() => setShowAll(true)} className="pill pill-ghost">
              Show all {topSongs.length} songs
            </button>
          </div>
        )}
      </section>
      )}
      <MusicLinks artist={data.name} className="mt-12 text-center text-lg" />
      <AdSlot slot="artist-foot" />
      <SupportBox />
    </article>
  );
}

function Highlight({
  label,
  title,
  detail,
  artistName,
}: {
  label: string;
  title: string;
  detail: string;
  artistName?: string;
}) {
  const content = (
    <div className="border-b border-rule pb-5 group">
      <p className="smallcaps mb-1">{label}</p>
      <p className={`font-serif text-3xl text-ink leading-tight ${artistName ? "group-hover:text-accent transition-colors" : ""}`}>
        {title}
      </p>
      <p className="text-[0.85rem] italic text-ink-mute mt-1">{detail}</p>
    </div>
  );

  if (artistName) {
    return (
      <Link
        href={songPath(artistName, title)}
        className="block no-underline"
      >
        {content}
      </Link>
    );
  }

  return content;
}

function Mini({ label, value }: { label: string; value: string }) {
  // On mobile (flex row), align left and let them sit side-by-side.
  // On desktop (contents → real grid columns), align right.
  return (
    <div className="text-left sm:text-right min-w-[3rem] sm:min-w-[3.5rem]">
      <div className="figure text-sm sm:text-base tabular-nums">{value}</div>
      <div className="smallcaps text-[0.62rem] sm:hidden">{label}</div>
    </div>
  );
}
