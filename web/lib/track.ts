import { track as vercelTrack } from "@vercel/analytics";

/**
 * One call for every event that matters to growth or money. Goes to Vercel
 * Web Analytics and, when GA4 is configured, to gtag, which also carries the
 * utm_* of an ad click through to the event.
 */
export type EventName =
  | "artist_view"
  | "outbound_click"
  | "share"
  | "wrapped_build"
  | "newsletter_signup"
  | "support_click";

type Props = Record<string, string | number | boolean | null>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function track(name: EventName, props: Props = {}): void {
  if (typeof window === "undefined") return;
  try {
    vercelTrack(name, props);
  } catch {
    /* analytics must never break the page */
  }
  window.gtag?.("event", name, props);
}
