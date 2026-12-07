import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What LyricStats measures, what it doesn't, and which partners see a click.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14 leading-relaxed">
      <p className="smallcaps text-accent">Privacy</p>
      <h1 className="display mt-2" style={{ fontSize: "clamp(2.25rem, 7vw, 3.5rem)" }}>What we measure.</h1>
      <ul className="mt-8 list-disc pl-5 space-y-3">
        <li>There are no accounts. Searches for artists and songs go to our API so we can answer them; we don't tie them to you.</li>
        <li>Text you paste into the song reader is analysed in your browser and never uploaded.</li>
        <li>We count visits and a few actions (searches, shares, outbound clicks) with Vercel Web Analytics, which uses no cookies and stores no personal data.</li>
        <li>If Google Analytics or an advertising partner is switched on, it may set cookies to tell us which ad or link brought you here. Where the law requires it, we ask first.</li>
        <li>Outbound links to Apple Music or ticket sellers may carry an affiliate tag so the partner knows the click came from us. What you do on their site is covered by their privacy policy.</li>
        <li>If you subscribe to the journal, your email address is held by our newsletter provider and used only to send the journal. Every issue has an unsubscribe link.</li>
      </ul>
      <p className="mt-8 text-ink-soft">Last updated 7 December 2026.</p>
    </article>
  );
}
