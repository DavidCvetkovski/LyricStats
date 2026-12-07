import { fetchArtist } from "@/lib/server";
import { CardFormat, INK_MUTE, INK_SOFT, OXBLOOD, cardFormat, renderCard } from "@/lib/card";
import { pct } from "@/lib/format";
import { summarise, wrappedNames } from "@/lib/wrapped";
import type { ArtistPayload } from "@/lib/types";

/** /card/wrapped?a=…&a=…[&format=story] — Lyric Wrapped as an image. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const names = wrappedNames(params.getAll("a"));
  const format: CardFormat = cardFormat(params.get("format"));
  const story = format === "story";
  // Square posts use the large type with the wide layout.
  const big = format !== "og";
  const payloads = (await Promise.all(names.map(fetchArtist))).filter((p): p is ArtistPayload => p !== null);
  const sum = summarise(payloads);

  const row = (label: string, who: string, value: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
      borderTop: `1px solid ${INK_MUTE}`, paddingTop: big ? 18 : 8, marginTop: big ? 22 : 8 }}>
      <span style={{ fontSize: big ? 34 : 22, color: INK_SOFT }}>{label}</span>
      <span style={{ display: "flex", fontSize: big ? 52 : 32 }}>{who}<span style={{ color: OXBLOOD, marginLeft: 12 }}>{value}</span></span>
    </div>
  );

  const body = sum ? (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontSize: big ? 36 : 22, color: OXBLOOD, letterSpacing: 4 }}>MY LYRIC WRAPPED · 2026</span>
      <span style={{ fontSize: big ? 116 : 64, lineHeight: 1.02, marginTop: 10 }}>
        {sum.words.toLocaleString("en-GB")} words
      </span>
      <span style={{ fontSize: big ? 40 : 26, color: INK_SOFT, marginTop: 6 }}>
        across {sum.songs.toLocaleString("en-GB")} songs by the artists I play most
      </span>
      <div style={{ display: "flex", flexDirection: "column", marginTop: big ? 56 : 18 }}>
        {row("Wordiest", sum.wordiest.name, `${sum.wordiest.perSong} / song`)}
        {row("Most varied", sum.mostVaried.name, pct(sum.mostVaried.variety))}
        {row("Repeats most", sum.mostRepetitive.name, pct(sum.mostRepetitive.repetition))}
      </div>
      {story && (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 72 }}>
          <span style={{ fontSize: 34, color: OXBLOOD, letterSpacing: 4 }}>THEIR WORDS</span>
          {sum.artists.map((a) => (
            <div key={a.name} style={{ display: "flex", justifyContent: "space-between", fontSize: 44, marginTop: 18 }}>
              <span>{a.name}</span><span style={{ color: INK_SOFT }}>“{a.word ?? "…"}”</span>
            </div>
          ))}
        </div>
      )}
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontSize: big ? 36 : 22, color: OXBLOOD, letterSpacing: 4 }}>LYRIC WRAPPED · 2026</span>
      <span style={{ fontSize: big ? 120 : 84, lineHeight: 1.02, marginTop: 12 }}>Your year in words.</span>
      <span style={{ fontSize: big ? 44 : 30, color: INK_SOFT, marginTop: 20 }}>
        Pick the artists you played most and see what they actually said.
      </span>
    </div>
  );
  return renderCard(format, body, "my-lyric-wrapped.png");
}
