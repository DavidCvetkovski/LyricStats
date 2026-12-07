"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";

/**
 * Share a reading: one quiet "Share" control that opens a small menu. Every
 * item is a plain link or a local action, so it works in in-app browsers that
 * block pop-ups, clipboard prompts and downloads: links open normally, copying
 * falls back to a selectable field, and the card opens in a preview the reader
 * can save from. `withCard` adds a "Get the card" button beside it, for pages
 * where the card is the point (Wrapped).
 */
export function ShareBar({ path, text, cardPath, what, className = "", withCard = false, align = "center" }: {
  path: string; text: string; cardPath: string; what: string; className?: string;
  withCard?: boolean; align?: "center" | "start";
}) {
  const [origin, setOrigin] = useState("https://lyricstats.dev");
  const [copied, setCopied] = useState<"" | "done" | "manual">("");
  const [canShare, setCanShare] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanShare(typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!menu) return;
    const away = (e: Event) => { if (!wrap.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [menu]);

  // Shared links carry utm_source=share, so analytics can tell how many
  // visits each share brings back (the number that decides whether ads pay).
  const url = (via: string) => {
    const u = new URL(path, origin);
    u.searchParams.set("utm_source", "share");
    u.searchParams.set("utm_medium", via);
    return u.toString();
  };

  async function copy() {
    track("share", { via: "copy", what });
    const link = url("copy");
    try {
      await navigator.clipboard.writeText(link);
      setCopied("done");
    } catch {
      if (legacyCopy(link)) setCopied("done");
      else setCopied("manual");
    }
    setMenu(false);
    setTimeout(() => setCopied((c) => (c === "done" ? "" : c)), 2200);
  }

  async function nativeShare() {
    track("share", { via: "native", what });
    setMenu(false);
    try {
      await navigator.share({ title: "LyricStats", text, url: url("native") });
    } catch {
      /* dismissed */
    }
  }

  function openCard() {
    setMenu(false);
    setCardOpen(true);
    track("share", { via: "card_open", what });
  }

  const item = "block w-full text-left px-4 py-2 text-sm text-ink hover:bg-paper-deep hover:text-accent transition-colors cursor-pointer";

  return (
    <span className={`inline-flex flex-col ${align === "start" ? "items-start" : "items-center"} ${className}`}>
      <span className="inline-flex items-center gap-5">
        {withCard && <button type="button" className="pill" onClick={openCard}>Get the card</button>}
        <span ref={wrap} className="relative inline-block">
          <button type="button" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}
            className="share-toggle" aria-live="polite">
            {copied === "done" ? "Link copied" : "Share"}
            <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3">
              <path d="M6 8V1.5M3.25 4.25 6 1.5l2.75 2.75M2 6.5V10.5h8V6.5" />
            </svg>
          </button>
          {menu && (
            <span role="menu" className={`absolute z-50 mt-2 w-52 border border-rule-strong bg-paper py-1.5 shadow-[0_18px_40px_-24px_rgba(26,22,20,0.55)] normal-case tracking-normal ${align === "start" ? "left-0" : "left-1/2 -translate-x-1/2"}`}>
              {canShare && <button type="button" role="menuitem" className={item} onClick={nativeShare}>Share to an app…</button>}
              <button type="button" role="menuitem" className={item} onClick={copy}>Copy link</button>
              <a role="menuitem" className={item} target="_blank" rel="noopener noreferrer"
                href={`https://x.com/intent/post?${new URLSearchParams({ text, url: url("x") })}`}
                onClick={() => { track("share", { via: "x", what }); setMenu(false); }}>Post on X</a>
              <a role="menuitem" className={item} target="_blank" rel="noopener noreferrer"
                href={`https://wa.me/?${new URLSearchParams({ text: `${text} ${url("whatsapp")}` })}`}
                onClick={() => { track("share", { via: "whatsapp", what }); setMenu(false); }}>Send on WhatsApp</a>
              {!withCard && (
                <>
                  <span className="my-1.5 block border-t border-rule" aria-hidden />
                  <button type="button" role="menuitem" className={item} onClick={openCard}>Get the card <span className="text-ink-mute">· image</span></button>
                </>
              )}
            </span>
          )}
        </span>
      </span>
      {copied === "manual" && (
        <input readOnly value={url("copy")} onFocus={(e) => e.currentTarget.select()} autoFocus
          aria-label="Link to copy" className="field mt-3 w-full max-w-md text-center text-sm" />
      )}
      {cardOpen && <CardDialog cardPath={cardPath} what={what} onClose={() => setCardOpen(false)} />}
    </span>
  );
}

function legacyCopy(value: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

const withFormat = (path: string, format: string) => `${path}${path.includes("?") ? "&" : "?"}format=${format}`;

/** The card at story and square size, to save and post. */
function CardDialog({ cardPath, what, onClose }: { cardPath: string; what: string; onClose: () => void }) {
  const [format, setFormat] = useState<"story" | "square">("story");
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const src = withFormat(cardPath, format);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = overflow;
      prev?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/60 p-4" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Your card"
        className="relative w-full max-w-md max-h-[92vh] overflow-auto bg-paper border border-rule-strong p-5 sm:p-6 shadow-2xl outline-none"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-baseline justify-between gap-4">
          <p className="smallcaps">Your card</p>
          <button type="button" onClick={onClose} className="text-ink-mute hover:text-accent text-xl leading-none" aria-label="Close">×</button>
        </div>
        <div className="mt-3 flex gap-2" role="tablist">
          {(["story", "square"] as const).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={format === f}
              onClick={() => { setFormat(f); setLoaded(false); }}
              className={`px-3 py-1 text-[0.68rem] uppercase tracking-[0.14em] border ${format === f ? "border-ink bg-ink text-paper" : "border-rule-strong text-ink-soft"}`}>
              {f === "story" ? "Story · 9:16" : "Post · 1:1"}
            </button>
          ))}
        </div>
        <div className={`mt-4 mx-auto bg-paper-deep ${format === "story" ? "aspect-[9/16] max-w-[17rem]" : "aspect-square max-w-[20rem]"} relative`}>
          {!loaded && <p className="absolute inset-0 flex items-center justify-center text-sm italic text-ink-mute">Setting the type…</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={src} src={src} alt="Your LyricStats card" onLoad={() => setLoaded(true)}
            className={`w-full h-full object-contain border border-rule-strong transition-opacity ${loaded ? "opacity-100" : "opacity-0"}`} />
        </div>
        <p className="mt-3 text-center text-xs text-ink-mute">On a phone, press and hold the card to save it.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <a href={src} download={`lyricstats-${what}-${format}.png`} className="pill"
            onClick={() => track("share", { via: `download_${format}`, what })}>Download ↓</a>
          <a href={src} target="_blank" rel="noopener noreferrer" className="pill pill-ghost">Open image ↗</a>
        </div>
      </div>
    </div>
  );
}
