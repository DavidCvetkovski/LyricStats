import { fetchSong } from "@/lib/server";
import { CardFormat, Figure, INK_SOFT, OXBLOOD, cardFormat, renderCard } from "@/lib/card";
import { artistName, mmss, pct } from "@/lib/format";
import { slugify } from "@/lib/slug";

/** /card/song?artist=…&title=…[&format=story|square] — the share card for a song reading. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const a = (params.get("artist") || "").slice(0, 80);
  const t = (params.get("title") || "").slice(0, 120);
  const format: CardFormat = cardFormat(params.get("format"));
  const story = format === "story";
  // Square posts use the large type with the wide layout.
  const big = format !== "og";
  const song = a && t ? await fetchSong(a, t).catch(() => null) : null;
  const title = song?.title ?? (t || "A close reading");
  const by = song ? artistName(song.artist) : a;
  const r = song?.reading;
  const hook = r?.top_line && r.top_line_n && r.top_line_n >= 3 ? r.top_line : null;
  const titleSize = big ? (title.length > 20 ? 96 : 140) : title.length > 26 ? 60 : title.length > 14 ? 84 : 104;

  const body = (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontSize: big ? 36 : 22, color: OXBLOOD, letterSpacing: 4 }}>A CLOSE READING</span>
      <span style={{ fontSize: titleSize, lineHeight: 1.02, marginTop: 10 }}>{title}</span>
      {by && <span style={{ fontSize: big ? 52 : 34, color: INK_SOFT, marginTop: 8 }}>by {by}</span>}
      {hook && (
        <span style={{ fontSize: big ? 44 : 26, color: INK_SOFT, marginTop: big ? 48 : 18, fontStyle: "italic" }}>
          “{hook.length > 60 ? hook.slice(0, 58) + "…" : hook}” × {r!.top_line_n}
        </span>
      )}
      {r && (
        <div style={{ display: "flex", flexDirection: story ? "column" : "row", gap: big ? 40 : 32, marginTop: big ? 72 : 30 }}>
          <Figure story={big} value={r.wc.toLocaleString("en-GB")} label="words" />
          <Figure story={big} value={r.uniq.toLocaleString("en-GB")} label="distinct" />
          {r.first != null && r.first >= 20
            ? <Figure story={big} value={mmss(r.first)} label="before the first word" />
            : <Figure story={big} value={pct(r.rep)} label="of lines repeated" />}
        </div>
      )}
    </div>
  );
  return renderCard(format, body, `lyricstats-${slugify(title) || "song"}.png`);
}
