"use client";

import { useState } from "react";
import { money } from "@/lib/money";
import { track } from "@/lib/track";

/**
 * The journal by email (the audience the site owns, and the cheapest
 * repeat visit there is) and a tip jar. Each half appears only once its
 * partner is configured; preview builds show what's missing instead.
 */
export function SupportBox() {
  const [state, setState] = useState<"idle" | "sent">("idle");
  const newsletter = money.newsletterAction || money.isPreview;
  const support = money.supportUrl || money.isPreview;
  if (!newsletter && !support) return null;

  return (
    <section className="border-t-4 border-double border-rule-strong mt-16 pt-8 grid gap-10 sm:grid-cols-[1.4fr_1fr]" aria-labelledby="support-heading">
      {newsletter && (
        <div>
          <p id="support-heading" className="smallcaps text-accent mb-2">The journal, by post</p>
          <p className="display text-2xl sm:text-3xl leading-tight">Four issues a year, written from the numbers.</p>
          <p className="mt-2 text-ink-soft">The next one reads the artists you keep looking up. No spam, one click to leave.</p>
          {state === "sent" ? (
            <p className="mt-5 font-serif italic text-lg">Thank you. Check your inbox to confirm.</p>
          ) : money.newsletterAction ? (
            <form className="mt-5 flex flex-col sm:flex-row gap-3" action={money.newsletterAction} method="post" target="_blank"
              onSubmit={() => { track("newsletter_signup", {}); setTimeout(() => setState("sent"), 0); }}>
              <label className="sr-only" htmlFor="newsletter-email">Email address</label>
              <input id="newsletter-email" name="email" type="email" required placeholder="you@example.com" className="field flex-1" />
              <button type="submit" className="pill">Subscribe</button>
            </form>
          ) : (
            <PreviewNote what="Newsletter signup" env="NEXT_PUBLIC_NEWSLETTER_ACTION" />
          )}
        </div>
      )}
      {support && (
        <div className="sm:border-l sm:border-rule sm:pl-8">
          <p className="smallcaps mb-2">Keep it independent</p>
          <p className="text-ink-soft">No paywall, no account. If a reading made you look twice, you can buy the next one a coffee.</p>
          {money.supportUrl ? (
            <a href={money.supportUrl} target="_blank" rel="noopener noreferrer"
              onClick={() => track("support_click", {})} className="pill mt-5 inline-flex">Support LyricStats ☕</a>
          ) : (
            <PreviewNote what="Tip jar" env="NEXT_PUBLIC_SUPPORT_URL" />
          )}
        </div>
      )}
    </section>
  );
}

function PreviewNote({ what, env }: { what: string; env: string }) {
  return (
    <p className="mt-5 border border-dashed border-rule-strong px-4 py-3 text-sm text-ink-mute">
      <span className="smallcaps text-accent">Preview only · </span>
      {what} isn't connected yet. Set <code className="font-mono text-[0.8rem]">{env}</code> on Vercel and it goes live; until then this box is hidden on the real site.
    </p>
  );
}
