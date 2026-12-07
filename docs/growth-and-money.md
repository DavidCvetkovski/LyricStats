# Growth and money (branch claude/project-thread-3c830f)

What this branch adds, and what David has to switch on. Nothing here spends
money or creates an account; every partner is an env var on the `lyricstats`
(web) Vercel project and the site behaves the same without it.

## What's built

| Feature | Where | Why |
| --- | --- | --- |
| Lyric Wrapped 2026 | `/wrapped`, `components/LyricWrapped.tsx` | Timely hook (recap season), the ad landing page, and a shareable card. Uses only `/api/artist`, so one cheap read per artist. |
| Share cards | `/card/artist?name=…`, `/card/wrapped?a=…` (`format=og\|story\|square`) | Every shared artist or Wrapped link previews as its own card; story size for Instagram/TikTok, square for ad images. |
| Share bar | `components/ShareBar.tsx` | Native share, copy, X, WhatsApp, story download. Shared links carry `utm_source=share&utm_medium=<channel>`. |
| Per-artist metadata | `app/page.tsx` | `/?name=X` gets its own title, description, canonical and card, so artist pages can rank and preview. |
| Listen on / Tour dates | `components/MusicLinks.tsx`, `lib/money.ts` | Spotify, Apple Music (affiliate), YouTube Music, Ticketmaster (affiliate). Click events tracked. |
| Journal by email + tip jar | `components/SupportBox.tsx` | Owned audience for each new issue; small direct support. |
| About (contact, affiliate disclosure), privacy; methodology comes from PR 7 | `/about`, `/privacy`, `/methodology` | First-time testers' and the journalist's top trust blocker; also required by AdSense and affiliate programs. |
| Analytics | `components/Analytics.tsx`, `lib/track.ts` | Vercel Web Analytics (cookieless) always; GA4 when configured. Events: `artist_view`, `wrapped_build`, `share`, `outbound_click`, `newsletter_signup`, `support_click`. |
| Display ads (off) | `components/AdSlot.tsx` | One labelled slot under the artist page, empty until AdSense is set. Don't turn on below ~10k visits/month. |

## What David sets up

1. **Vercel Web Analytics**: project `lyricstats` → Analytics → Enable (free on Hobby; custom events need Pro, page views don't).
2. **GA4** (free): create a property, set `NEXT_PUBLIC_GA_ID=G-…`. Mark `wrapped_build` and `share` as key events. EU visitors: add a consent banner before turning this on in production.
3. **Apple Services Performance Partners** (free, performance-partners.apple.com): when approved, set `NEXT_PUBLIC_APPLE_AFFILIATE_TOKEN`.
4. **Ticketmaster affiliate via Impact** (free to apply): set `NEXT_PUBLIC_TICKETS_AFFILIATE_PREFIX` to the deep-link prefix ending in `?u=`.
5. **Newsletter** (Buttondown free tier or similar): set `NEXT_PUBLIC_NEWSLETTER_ACTION` to the embed form's action URL. Until then the form only records the intent.
6. **Tip jar** (Ko-fi or Buy Me a Coffee): set `NEXT_PUBLIC_SUPPORT_URL`.
7. **Contact**: set `NEXT_PUBLIC_CONTACT_EMAIL` (otherwise /about points to GitHub issues).
8. **ChatGPT Ads pixel**: when the ads account exists, paste the pixel snippet from ads.openai.com into `components/Analytics.tsx` and fire its conversion on `wrapped_build`/`share` (see `lib/track.ts`).
9. **AdSense** (later): `NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-…` and replace the `slot` id.

All `NEXT_PUBLIC_*` values are baked in at build time: redeploy after changing them.
