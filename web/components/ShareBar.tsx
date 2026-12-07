"use client";

import { useState } from "react";
import { track } from "@/lib/track";

/**
 * Share a reading: the system sheet where there is one, otherwise a copied
 * link, a post, or the story-sized card to drop into Instagram or TikTok.
 */
export function ShareBar({ path, text, cardPath, what, className = "" }: {
  path: string; text: string; cardPath: string; what: string; className?: string;
}) {
  const [copied, setCopied] = useState(false);
  // Shared links carry utm_source=share, so analytics can tell how many
  // visits each share brings back (the number that decides whether ads pay).
  const url = (via = "link") => {
    const u = new URL(path, window.location.origin);
    u.searchParams.set("utm_source", "share");
    u.searchParams.set("utm_medium", via);
    return u.toString();
  };

  async function nativeShare() {
    track("share", { via: "native", what });
    try {
      await navigator.share({ title: "LyricStats", text, url: url("native") });
    } catch {
      /* dismissed */
    }
  }

  async function copy() {
    track("share", { via: "copy", what });
    try {
      await navigator.clipboard.writeText(url("copy"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url("copy"));
    }
  }

  const open = (via: string, href: string) => () => {
    track("share", { via, what });
    window.open(href, "_blank", "noopener,noreferrer");
  };

  const btn = "pill-ghost px-3 py-1.5 text-[0.7rem] uppercase tracking-[0.12em] border border-rule-strong hover:text-accent";
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`} aria-label="Share">
      {canShare && <button type="button" className={btn} onClick={nativeShare}>Share</button>}
      <button type="button" className={btn} onClick={copy} aria-live="polite">{copied ? "Link copied" : "Copy link"}</button>
      <button type="button" className={btn}
        onClick={() => open("x", `https://x.com/intent/post?${new URLSearchParams({ text, url: url("x") })}`)()}>Post on X</button>
      <button type="button" className={btn}
        onClick={() => open("whatsapp", `https://wa.me/?${new URLSearchParams({ text: `${text} ${url("whatsapp")}` })}`)()}>WhatsApp</button>
      <a className={btn} href={`${cardPath}${cardPath.includes("?") ? "&" : "?"}format=story`} download
        onClick={() => track("share", { via: "story_card", what })}>Story card ↓</a>
    </div>
  );
}
