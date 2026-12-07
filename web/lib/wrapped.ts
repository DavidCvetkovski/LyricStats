import type { ArtistPayload } from "./types";
import { vocabulary } from "./filler";
import { artistName } from "./format";
import { shareable } from "./shareable";

/** Up to five artists, de-duplicated, from ?a=…&a=… */
export function wrappedNames(raw: string | string[] | undefined): string[] {
  const list = (Array.isArray(raw) ? raw : raw ? [raw] : [])
    .map((s) => s.trim().slice(0, 80))
    .filter(Boolean);
  const seen = new Set<string>();
  return list.filter((n) => {
    const k = n.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 5);
}

export function wrappedPath(names: string[]): string {
  const p = new URLSearchParams();
  names.forEach((n) => p.append("a", n));
  return `/wrapped?${p.toString()}`;
}

export type WrappedArtist = {
  name: string;
  songs: number;
  words: number;
  perSong: number;
  variety: number;
  repetition: number;
  word: string | null;
  /** Songs the signature word appears in. */
  wordSongs: number | null;
  wpm: number | null;
  questions: number | null;
  careerLine: { line: string; count: number; title: string } | null;
};

export type WrappedSummary = {
  artists: WrappedArtist[];
  songs: number;
  words: number;
  wordiest: WrappedArtist;
  mostVaried: WrappedArtist;
  mostRepetitive: WrappedArtist;
  fastest: WrappedArtist | null;
  mostQuestions: WrappedArtist | null;
};

/**
 * The artist's signature word (the site's headline word), else the word they
 * say most, skipping anything that shouldn't be on a card someone posts.
 */
export function signatureWord(p: ArtistPayload): string | null {
  const s = p.stats;
  const candidates = [
    s.signature?.word,
    ...(s.signature?.words ?? []).map(([w]) => w),
    s.signature?.staple?.word,
    ...(s.signature?.staples ?? []).map(([w]) => w),
    ...vocabulary(s.top_words_no_stop ?? []).map(([w]) => w),
  ];
  return candidates.find((w) => shareable(w)) ?? null;
}

/** Songs the chosen word appears in, when the API says. */
function wordSongs(p: ArtistPayload, word: string | null): number | null {
  if (!word) return null;
  const sig = p.stats.signature;
  if (sig?.word === word) return sig.songs;
  const hit = [...(sig?.words ?? []), ...(sig?.staples ?? [])].find(([w]) => w === word);
  return hit ? hit[1] : null;
}

export function summarise(payloads: ArtistPayload[]): WrappedSummary | null {
  if (!payloads.length) return null;
  const artists: WrappedArtist[] = payloads.map((p) => {
    const word = signatureWord(p);
    return {
    name: artistName(p.name),
    songs: p.stats.song_count,
    words: p.stats.total_words,
    perSong: Math.round(p.stats.avg_words_per_song),
    variety: p.stats.avg_ttr,
    repetition: p.stats.avg_repetition_ratio,
    word,
    wordSongs: wordSongs(p, word),
    wpm: p.stats.avg_wpm ? Math.round(p.stats.avg_wpm) : null,
    questions: p.stats.question_share ?? null,
    careerLine:
      p.stats.career_line &&
      p.stats.career_line.count >= 3 &&
      !p.stats.career_line.line.trim().startsWith("(") &&
      p.stats.career_line.line.split(/\s+/).length >= 3 &&
      p.stats.career_line.line.split(/\s+/).every(shareable)
        ? p.stats.career_line
        : null,
  };
  });
  const by = (f: (a: WrappedArtist) => number) => artists.reduce((best, a) => (f(a) > f(best) ? a : best));
  return {
    artists,
    songs: artists.reduce((n, a) => n + a.songs, 0),
    words: artists.reduce((n, a) => n + a.words, 0),
    wordiest: by((a) => a.perSong),
    mostVaried: by((a) => a.variety),
    mostRepetitive: by((a) => a.repetition),
    fastest: artists.some((a) => a.wpm) ? by((a) => a.wpm ?? 0) : null,
    mostQuestions: artists.some((a) => a.questions) ? by((a) => a.questions ?? 0) : null,
  };
}
