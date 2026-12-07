import { describe, expect, it } from "vitest";
import { summarise, wrappedNames, wrappedPath } from "./wrapped";
import type { ArtistPayload } from "./types";

function artist(name: string, perSong: number, ttr: number, rep: number, staple: string): ArtistPayload {
  return {
    name, genius_url: null, songs: [], cached_total: 10, sampled: 10,
    stats: {
      song_count: 10, total_words: perSong * 10, total_unique_words: 0, avg_words_per_song: perSong,
      avg_ttr: ttr, avg_chorus_ratio: 0, avg_repetition_ratio: rep, top_words: [], top_words_no_stop: [],
      longest_song: {}, shortest_song: {}, richest_song: {},
      signature: { lang: "en", word: staple, songs: 1, uses: 1, share: 0, quote: null, words: [],
        staple: { word: "x" + staple, songs: 5, uses: 9, share: 0.5 }, curated: false },
    },
  };
}

describe("lyric wrapped", () => {
  it("keeps five distinct names", () => {
    expect(wrappedNames(["Drake", "drake ", "SZA", "", "A", "B", "C", "D"])).toEqual(["Drake", "SZA", "A", "B", "C"]);
    expect(wrappedNames(undefined)).toEqual([]);
    expect(wrappedPath(["Bad Bunny", "SZA"])).toBe("/wrapped?a=Bad+Bunny&a=SZA");
  });

  it("names the wordiest, most varied and most repetitive", () => {
    const s = summarise([artist("drake", 600, 0.4, 0.3, "girl"), artist("Adele", 250, 0.5, 0.45, "love")])!;
    expect(s.wordiest.name).toBe("Drake");
    expect(s.mostVaried.name).toBe("Adele");
    expect(s.mostRepetitive.name).toBe("Adele");
    expect(s.words).toBe(8500);
    expect(s.artists[0].word).toBe("girl");
  });

  it("never puts a slur or strong profanity on a card", () => {
    const a = artist("X", 300, 0.4, 0.3, "nigga");
    a.stats.signature!.words = [["nigga", 9, 9], ["shit", 8, 8], ["city", 7, 7]];
    a.stats.career_line = { line: "fuck it up", count: 9, title: "T" };
    const s = summarise([a])!;
    expect(s.artists[0].word).toBe("city");
    expect(s.artists[0].wordSongs).toBe(7);
    expect(s.artists[0].careerLine).toBeNull();
  });
});
