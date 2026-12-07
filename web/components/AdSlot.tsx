"use client";

import { useEffect, useRef } from "react";
import { money } from "@/lib/money";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * One labelled display-ad slot. Renders nothing until AdSense is configured,
 * so the reading pages stay clean while traffic is too small to pay.
 */
export function AdSlot({ slot }: { slot: string }) {
  const pushed = useRef(false);
  useEffect(() => {
    if (!money.adsenseClient || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* blocked */
    }
  }, []);
  if (!money.adsenseClient) return null;
  return (
    <aside className="my-12 text-center" aria-label="Advertisement">
      <p className="smallcaps mb-2 text-ink-mute">Advertisement</p>
      <ins className="adsbygoogle" style={{ display: "block" }} data-ad-client={money.adsenseClient}
        data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  );
}
