import type { Signature } from "./types";

/**
 * A word has to turn up across a catalogue before it can speak for it: one
 * refrain sung two hundred times ("lie-la-lie") is one song's hook, not the
 * artist's vocabulary.
 */
export function minSongs(songCount: number, share: number, floor: number): number {
  return Math.max(floor, Math.ceil(songCount * share));
}

/** Staples: in at least 3 songs, or 3% of the catalogue. */
export const stapleMin = (songCount: number) => minSongs(songCount, 0.03, 3);
/** The signature: in at least 5 songs, or 5% of the catalogue. */
export const signatureMin = (songCount: number) => minSongs(songCount, 0.05, 5);

/** The words said most, among words spread across enough songs. */
export function spreadStaples(rows: [string, number, number][], songCount: number): [string, number][] {
  const min = stapleMin(songCount);
  return rows.filter(([, songs]) => songs >= min).map(([word, , uses]) => [word, uses]);
}

/**
 * The signature with its weak words held back. When the computed signature
 * sits in too few songs, the strongest runner-up that clears the bar takes
 * its place (without the quote, which belongs to the first word). Null when
 * no word clears it.
 */
export function steadySignature(signature: Signature | null, songCount: number): Signature | null {
  if (!signature) return null;
  const min = signatureMin(songCount);
  // The list beside it asks less of each word than the one word chosen to lead.
  const words = signature.words.filter(([, songs]) => songs >= stapleMin(songCount));
  const leaders = words.filter(([, songs]) => songs >= min);
  if (signature.songs >= min) return { ...signature, words };
  const next = leaders[0];
  if (!next) return { ...signature, words: [], word: "", songs: 0, uses: 0, quote: null };
  // The leader moves to the top of the list; the rest keep their order.
  return {
    ...signature,
    word: next[0], songs: next[1], uses: next[2], quote: null,
    words: [next, ...words.filter(([w]) => w !== next[0])],
  };
}
