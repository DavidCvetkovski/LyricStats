import { fetchArtist } from "@/lib/server";
import { CardFormat, Figure, INK_SOFT, OXBLOOD, cardFormat, renderCard } from "@/lib/card";
import { artistName, pct } from "@/lib/format";
import { signatureWord } from "@/lib/wrapped";
import { slugify } from "@/lib/slug";

/** /card/artist?name=…[&format=story] — the share card for an artist page. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const raw = (params.get("name") || "").trim().slice(0, 80);
  const format: CardFormat = cardFormat(params.get("format"));
  const story = format === "story";
  // Square posts use the large type with the wide layout.
  const big = format !== "og";
  const data = raw ? await fetchArtist(raw) : null;
  const name = data ? artistName(data.name) : raw || "Any artist";
  const s = data?.stats;
  const word = data ? signatureWord(data) : null;
  const nameSize = big ? (name.length > 16 ? 120 : 160) : name.length > 18 ? 76 : 104;

  const body = (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontSize: big ? 36 : 24, color: OXBLOOD, letterSpacing: 4 }}>A CAREER, IN FIGURES</span>
      <span style={{ fontSize: nameSize, lineHeight: 1.02, marginTop: 12 }}>{name}</span>
      {word && (
        <span style={{ fontSize: big ? 52 : 34, color: INK_SOFT, marginTop: big ? 28 : 14 }}>
          Their word: “{word}”
        </span>
      )}
      {s ? (
        <div style={{ display: "flex", flexDirection: story ? "column" : "row", gap: big ? 40 : 32, marginTop: big ? 80 : 36 }}>
          <Figure story={big} value={s.song_count.toLocaleString("en-GB")} label="songs read" />
          <Figure story={big} value={Math.round(s.avg_words_per_song).toLocaleString("en-GB")} label="words per song" />
          <Figure story={big} value={pct(s.avg_repetition_ratio)} label="of lines repeated" />
        </div>
      ) : (
        <span style={{ fontSize: big ? 48 : 32, color: INK_SOFT, marginTop: 24 }}>
          Vocabulary, repetition and the words they keep coming back to.
        </span>
      )}
    </div>
  );
  return renderCard(format, body, `lyricstats-${slugify(name) || "artist"}.png`);
}
