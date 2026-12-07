import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "What LyricStats is, who makes it, how it pays for itself, and how to reach us.",
  alternates: { canonical: "/about" },
};

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
const REPO = "https://github.com/DavidCvetkovski/LyricStats";

export default function About() {
  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14">
      <p className="smallcaps text-accent">About</p>
      <h1 className="display mt-2" style={{ fontSize: "clamp(2.25rem, 7vw, 3.5rem)" }}>Music, read closely.</h1>
      <p className="mt-4 font-serif italic text-xl text-ink-soft">
        LyricStats reads lyrics as text: it counts words, lines and repeats, and nothing else. A number here is a
        description, never a verdict on quality.
      </p>

      <h2 className="smallcaps mt-12 mb-3">How we count</h2>
      <p className="leading-relaxed">
        Where the lyrics come from, how every figure is measured and what the numbers can't tell you are all on the{" "}
        <Link href="/methodology" className="reading-link">methodology page</Link>.
      </p>

      <h2 className="smallcaps mt-10 mb-3">How the site pays for itself</h2>
      <p className="leading-relaxed">
        Some “Listen on” and “Tour dates” links are affiliate links: if you sign up or buy a ticket after
        clicking, we may earn a small commission at no cost to you. Readers can also chip in directly. None of
        this changes a single number. The <Link href="/privacy" className="reading-link">privacy note</Link> says
        what we measure.
      </p>

      <h2 className="smallcaps mt-10 mb-3">Contact</h2>
      <p className="leading-relaxed">
        LyricStats is an independent project by David Cvetkovski.{" "}
        {CONTACT ? (
          <>Write to <a className="reading-link" href={`mailto:${CONTACT}`}>{CONTACT}</a> for corrections, press or data requests.</>
        ) : (
          <>For corrections, press or data requests, open an issue on <a className="reading-link" href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer">GitHub</a>.</>
        )}
      </p>
    </article>
  );
}
