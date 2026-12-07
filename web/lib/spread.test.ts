import { describe, expect, it } from "vitest";
import { spreadStaples, steadySignature } from "./spread";
import type { Signature } from "./types";

const sig = (over: Partial<Signature>): Signature => ({
  lang: "en", word: "fell", songs: 3, uses: 10, share: 0, quote: { line: "x", title: "y", times: 1 },
  words: [["fell", 3, 10], ["lay", 3, 11], ["home", 9, 23]], staple: null, curated: false, ...over,
});

describe("spreadStaples", () => {
  it("drops a word that only one refrain carries", () => {
    const rows: [string, number, number][] = [["lie", 2, 197], ["love", 13, 34], ["home", 9, 23]];
    expect(spreadStaples(rows, 110)).toEqual([["love", 34], ["home", 23]]);
  });
});

describe("steadySignature", () => {
  it("promotes the strongest runner-up when the signature is in too few songs", () => {
    const s = steadySignature(sig({}), 110)!;
    expect(s.word).toBe("home");
    expect(s.songs).toBe(9);
    expect(s.quote).toBeNull();
    // The list keeps words in 4+ songs (3% of 110), the leader first.
    expect(s.words.map(([w]) => w)).toEqual(["home"]);
  });
  it("keeps a signature that is spread wide enough", () => {
    const s = steadySignature(sig({ word: "compton", songs: 76, words: [["compton", 76, 132]] }), 374)!;
    expect(s.word).toBe("compton");
    expect(s.quote).not.toBeNull();
  });
  it("empties when nothing clears the bar", () => {
    const s = steadySignature(sig({ words: [["fell", 3, 10]] }), 110)!;
    expect(s.word).toBe("");
  });
});
