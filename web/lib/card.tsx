import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

export const PAPER = "#f6f1e8";
export const INK = "#1a1614";
export const INK_SOFT = "#4a423d";
export const INK_MUTE = "#71675e";
export const OXBLOOD = "#7a1f2b";

export type CardFormat = "og" | "story" | "square";

export function cardFormat(v: string | null): CardFormat {
  return v === "story" || v === "square" ? v : "og";
}

export const CARD_SIZE = {
  og: { width: 1200, height: 630 },
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
} as const;

/** The paper frame every card shares, with the wordmark at the foot. */
export async function renderCard(format: CardFormat, body: ReactNode, filename: string): Promise<Response> {
  const fraunces = await readFile(join(process.cwd(), "assets/fonts/Fraunces-SemiBold.ttf"));
  const story = format !== "og";
  const res = new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          background: PAPER, color: INK, padding: story ? 88 : 56,
          border: `3px solid ${INK}`, boxShadow: `inset 0 0 0 9px ${PAPER}, inset 0 0 0 10px ${INK}`,
          fontFamily: "Fraunces",
        }}
      >
        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center" }}>{body}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
          borderTop: `2px solid ${INK}`, paddingTop: story ? 28 : 18, fontSize: story ? 44 : 30 }}>
          <span>LyricStats</span>
          <span style={{ color: OXBLOOD, fontSize: story ? 34 : 24 }}>lyricstats.dev</span>
        </div>
      </div>
    ),
    {
      ...CARD_SIZE[format],
      fonts: [{ name: "Fraunces", data: fraunces, style: "normal", weight: 600 }],
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        ...(format === "story" ? { "Content-Disposition": `attachment; filename="${filename}"` } : {}),
      },
    },
  );
  return res;
}

export function Figure({ value, label, story }: { value: string; label: string; story: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, borderTop: `1px solid ${INK_MUTE}`, paddingTop: story ? 18 : 12 }}>
      <span style={{ fontSize: story ? 96 : 64, lineHeight: 1 }}>{value}</span>
      <span style={{ fontSize: story ? 32 : 22, color: INK_SOFT, marginTop: 8 }}>{label}</span>
    </div>
  );
}
