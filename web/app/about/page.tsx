import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About and methodology",
  description:
    "How LyricStats counts: where the lyrics come from, what each figure means, what it can't tell you, and how to reach us.",
  alternates: { canonical: "/about" },
};

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
const REPO = "https://github.com/DavidCvetkovski/LyricStats";

const FIGURES: [string, string][] = [
  ["Words", "Every word token in the lyric, after section labels such as [Chorus] are removed."],
  ["Distinct words", "How many different words appear. “Love” and “love” are one word; “love” and “loving” are two."],
  ["Lexical variety", "Distinct words divided by all words, per song, then averaged across the catalogue. Longer songs score lower almost by arithmetic, so compare songs of similar length."],
  ["Chorus share", "The share of lines that sit inside a section marked as a chorus or hook. Lyrics with no section labels count as zero, not as unknown."],
  ["Repetition", "One minus the share of lines that appear only once. 40% means four lines in ten are repeats of a line sung elsewhere in the song."],
  ["Signature words", "Words an artist leans on more than most artists do, counted across many of their songs rather than one."],
  ["Percentile against artists", "Where an artist sits among the artists in the dataset. 77th percentile means a higher figure than 77% of them, which is not always the same as “more” of the thing named."],
];

export default function About() {
  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14">
      <p className="smallcaps text-accent">About · Methodology · Contact</p>
      <h1 className="display mt-2" style={{ fontSize: "clamp(2.25rem, 7vw, 3.5rem)" }}>How we count.</h1>
      <p className="mt-4 font-serif italic text-xl text-ink-soft">
        LyricStats reads lyrics as text: it counts words, lines and repeats, and nothing else. It does not
        listen to the music, and a number here is a description, never a verdict on quality.
      </p>

      <h2 className="smallcaps mt-12 mb-3">Where the lyrics come from</h2>
      <p className="leading-relaxed">
        Artist catalogues start from a public dataset of song lyrics transcribed on Genius, refreshed with
        songs fetched from Genius when a reader opens an artist or song we don't have yet. Timed lyrics, where
        a song has them, come from LRCLIB. We filter out interludes, skits, liner notes and obvious
        non-songs, and we merge duplicate titles, but a catalogue can still include features, covers or
        alternate versions. When you spot one, tell us and we'll fix it.
      </p>

      <h2 className="smallcaps mt-10 mb-3">What each figure means</h2>
      <dl className="divide-y divide-rule border-t border-b border-rule">
        {FIGURES.map(([term, def]) => (
          <div key={term} className="py-4 grid sm:grid-cols-[12rem_1fr] gap-2">
            <dt className="font-serif text-lg">{term}</dt>
            <dd className="text-ink-soft leading-relaxed">{def}</dd>
          </div>
        ))}
      </dl>

      <h2 className="smallcaps mt-10 mb-3">What the numbers can't tell you</h2>
      <ul className="list-disc pl-5 space-y-2 leading-relaxed text-ink-soft">
        <li>Transcriptions differ. Ad-libs, repeated hooks written once with “x2”, and missing verses all move the counts.</li>
        <li>An artist page reads at most 500 songs, so the very largest catalogues are a sample.</li>
        <li>Lexical variety falls as songs get longer, so a long-winded artist can look less varied than they are.</li>
        <li>Counts treat every language the same way, and stopword lists are shortest outside English.</li>
      </ul>

      <h2 className="smallcaps mt-10 mb-3">Citing LyricStats</h2>
      <p className="leading-relaxed">
        You're welcome to quote any figure. Please link the page you took it from and the date, since catalogues
        change as we clean them: <span className="font-mono text-[0.9rem]">LyricStats, “Taylor Swift”, lyricstats.dev, 7 December 2026.</span>
      </p>

      <h2 className="smallcaps mt-10 mb-3">How the site pays for itself</h2>
      <p className="leading-relaxed">
        Some “Listen on” and “Tour dates” links are affiliate links: if you sign up or buy a ticket after
        clicking, we may earn a small commission at no cost to you. Readers can also chip in directly. None of
        this changes a single number. See the <Link href="/privacy" className="reading-link">privacy note</Link> for what we measure.
      </p>

      <h2 className="smallcaps mt-10 mb-3">Contact</h2>
      <p className="leading-relaxed">
        LyricStats is an independent project by David Cvetkovski.{" "}
        {CONTACT ? (
          <>Write to <a className="reading-link" href={`mailto:${CONTACT}`}>{CONTACT}</a> for corrections, press or data requests.</>
        ) : (
          <>For corrections, press or data requests, open an issue on <a className="reading-link" href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer">GitHub</a>.</>
        )}{" "}
        The code is open on <a className="reading-link" href={REPO} target="_blank" rel="noopener noreferrer">GitHub</a>.
      </p>
    </article>
  );
}
