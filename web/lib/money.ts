/**
 * Everything that earns or measures, in one place. Each partner is switched
 * on by a public env var and stays a plain outbound link without one, so the
 * site works the same before any account exists.
 *
 *   NEXT_PUBLIC_APPLE_AFFILIATE_TOKEN   Apple Services Performance Partners "at" token
 *   NEXT_PUBLIC_TICKETS_AFFILIATE_PREFIX  deep-link prefix ending in "?u=" (Ticketmaster via Impact)
 *   NEXT_PUBLIC_SUPPORT_URL             Ko-fi / Buy Me a Coffee page
 *   NEXT_PUBLIC_NEWSLETTER_ACTION       form action of the newsletter provider (Buttondown embed URL)
 *   NEXT_PUBLIC_GA_ID                   GA4 measurement id (G-XXXX)
 *   NEXT_PUBLIC_ADSENSE_CLIENT          ca-pub-XXXX; ad slots stay empty without it
 */
export const money = {
  appleToken: process.env.NEXT_PUBLIC_APPLE_AFFILIATE_TOKEN || "",
  ticketsPrefix: process.env.NEXT_PUBLIC_TICKETS_AFFILIATE_PREFIX || "",
  supportUrl: process.env.NEXT_PUBLIC_SUPPORT_URL || "",
  newsletterAction: process.env.NEXT_PUBLIC_NEWSLETTER_ACTION || "",
  gaId: process.env.NEXT_PUBLIC_GA_ID || "",
  adsenseClient: process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "",
  /** Preview builds show unconfigured partners as labelled placeholders; production hides them. */
  isPreview: (process.env.NEXT_PUBLIC_VERCEL_ENV || "development") !== "production",
};

export type Outbound = { id: "spotify" | "apple" | "youtube" | "tickets"; label: string; href: string };

function q(artist: string, title?: string): string {
  return [artist.trim(), title?.trim()].filter(Boolean).join(" ");
}

export function spotifyUrl(artist: string, title?: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(q(artist, title))}`;
}

export function appleMusicUrl(artist: string, title?: string, token = money.appleToken): string {
  const p = new URLSearchParams({ term: q(artist, title) });
  if (token) {
    p.set("at", token);
    p.set("ct", "lyricstats");
  }
  return `https://music.apple.com/us/search?${p.toString()}`;
}

export function youtubeMusicUrl(artist: string, title?: string): string {
  return `https://music.youtube.com/search?${new URLSearchParams({ q: q(artist, title) })}`;
}

export function ticketsUrl(artist: string, prefix = money.ticketsPrefix): string {
  const direct = `https://www.ticketmaster.com/search?${new URLSearchParams({ q: artist.trim() })}`;
  return prefix ? `${prefix}${encodeURIComponent(direct)}` : direct;
}

/** The links under an artist or a song, in the order a fan reaches for them. */
export function outboundLinks(artist: string, title?: string): Outbound[] {
  const links: Outbound[] = [
    { id: "spotify", label: "Spotify", href: spotifyUrl(artist, title) },
    { id: "apple", label: "Apple Music", href: appleMusicUrl(artist, title) },
    { id: "youtube", label: "YouTube Music", href: youtubeMusicUrl(artist, title) },
  ];
  if (!title) links.push({ id: "tickets", label: "Tour dates", href: ticketsUrl(artist) });
  return links;
}
