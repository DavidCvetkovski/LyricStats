import { describe, expect, it } from "vitest";
import { appleMusicUrl, outboundLinks, ticketsUrl } from "./money";

describe("outbound links", () => {
  it("adds the Apple affiliate token only when there is one", () => {
    expect(appleMusicUrl("Bad Bunny", undefined, "")).toBe("https://music.apple.com/us/search?term=Bad+Bunny");
    expect(appleMusicUrl("Bad Bunny", "DtMF", "abc")).toContain("term=Bad+Bunny+DtMF&at=abc&ct=lyricstats");
  });

  it("wraps the ticket search in the affiliate prefix", () => {
    expect(ticketsUrl("Queen", "")).toBe("https://www.ticketmaster.com/search?q=Queen");
    expect(ticketsUrl("Queen", "https://aff.example/c/1/2/3?u=")).toBe(
      "https://aff.example/c/1/2/3?u=" + encodeURIComponent("https://www.ticketmaster.com/search?q=Queen"),
    );
  });

  it("offers tour dates for artists but not for songs", () => {
    expect(outboundLinks("Drake").map((l) => l.id)).toContain("tickets");
    expect(outboundLinks("Drake", "Hotline Bling").map((l) => l.id)).not.toContain("tickets");
  });
});
