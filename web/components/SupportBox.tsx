"use client";

import { useState } from "react";
import { money } from "@/lib/money";
import { track } from "@/lib/track";

/**
 * The journal by email (the audience the site owns, and the cheapest
 * repeat visit there is) and a tip jar for readers who want to chip in.
 */
export function SupportBox() {
  const [sent, setSent] = useState(false);
  return (
    <section className="border-t border-b border-rule-strong py-8 my-10 grid gap-8 sm:grid-cols-[1.4fr_1fr]" aria-labelledby="support-heading">
      <div>
        <p id="support-heading" className="smallcaps mb-2">The journal, by post</p>
        <p className="font-serif text-xl leading-snug">Four issues a year. The next one reads the artists you keep looking up.</p>
        {sent ? (
          <p className="mt-4 font-serif italic text-ink-soft">Thank you. Look out for the next issue.</p>
        ) : (
          <form
            className="mt-4 flex flex-col sm:flex-row gap-3"
            action={money.newsletterAction || undefined}
            method="post"
            target="_blank"
            onSubmit={(e) => {
              track("newsletter_signup", { configured: Boolean(money.newsletterAction) });
              if (!money.newsletterAction) e.preventDefault();
              setTimeout(() => setSent(true), 0);
            }}
          >
            <label className="sr-only" htmlFor="newsletter-email">Email address</label>
            <input id="newsletter-email" name="email" type="email" required placeholder="you@example.com" className="field flex-1" />
            <button type="submit" className="pill">Subscribe</button>
          </form>
        )}
      </div>
      <div className="sm:border-l sm:border-rule sm:pl-8">
        <p className="smallcaps mb-2">Keep it independent</p>
        <p className="text-[0.95rem] text-ink-soft">No paywall, no account. If a reading made you look twice, you can buy the next one a coffee.</p>
        <a
          href={money.supportUrl || "https://ko-fi.com/"}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("support_click", { configured: Boolean(money.supportUrl) })}
          className="pill mt-4 inline-block"
        >
          Support LyricStats ☕
        </a>
      </div>
    </section>
  );
}
