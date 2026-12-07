import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How we count",
  description: "Where LyricStats' lyrics come from, how every figure is measured, and what the numbers can't tell you.",
  alternates: { canonical: "/methodology" },
};

const MEASURES: [string, string][] = [
  ["Words", "Runs of letters, apostrophes kept inside (“don’t” is one word), in any script. Section labels like [Chorus] and lines with no letters (“♪”) are not counted."],
  ["Distinct words · variety", "Different words divided by all words, per song, then averaged across the catalogue. Short songs score higher by nature, so compare songs of similar length."],
  ["Line repetition · the echo", "The share of a song’s lines that repeat a line already sung, word for word."],
  ["The hook", "The share of lines that come back three times or more. A song’s hook is the line it repeats most, once it is sung at least three times."],
  ["Rhyme", "The share of neighbouring lines whose last three letters match, accents set aside. A rough measure: it misses slant rhyme and catches some accidents."],
  ["Words a minute", "Words divided by the recording’s length, for recordings over 30 seconds."],
  ["First word, silences, the clock", "From time-stamped (synced) lyrics where they exist. A first word timed past the middle of a song is treated as a missing timing, not shown."],
  ["Questions", "Lines that end in a question mark."],
  ["Staples", "An artist’s most-used words, with grammar and ad-libs set aside, among words heard in at least 3 songs (or 3% of the catalogue)."],
  ["The signature", "A word the artist uses across at least 5% of their songs that other artists singing in the same language rarely use."],
];

export default function Methodology() {
  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 pt-8 sm:pt-10 pb-16 sm:pb-20">
      <p className="smallcaps mb-2">About the figures</p>
      <h1 className="display text-ink" style={{ fontSize: "clamp(2.25rem, 8vw, 4rem)" }}>
        How we count.
      </h1>
      <p className="mt-4 font-serif italic text-xl text-ink-soft">
        Every number on LyricStats is counted from lyric text by the same rules. Here they are, with what they
        cannot tell you.
      </p>

      <section className="mt-12 border-t border-rule-strong pt-8">
        <h2 className="display text-2xl sm:text-3xl mb-4">Where the words come from</h2>
        <p className="font-serif text-lg leading-relaxed text-ink">
          Lyrics and their timings come mostly from LRCLIB, an open database of song lyrics; catalogues and some
          texts come from Genius and lyrics.ovh. Each song is read from one transcription. Another transcription
          would change a count slightly; the shape holds. A catalogue keeps one version of each song and sets
          aside live takes, remixes and songs credited to other artists, by rule and by hand review. Mistakes
          still get through: if you find one, tell us (below).
        </p>
      </section>

      <section className="mt-12 border-t border-rule-strong pt-8">
        <h2 className="display text-2xl sm:text-3xl mb-6">The measures</h2>
        <dl className="divide-y divide-rule border-y border-rule">
          {MEASURES.map(([term, def]) => (
            <div key={term} className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
              <dt className="smallcaps text-ink pt-1">{term}</dt>
              <dd className="font-serif text-base leading-relaxed text-ink-soft">{def}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-12 border-t border-rule-strong pt-8">
        <h2 className="display text-2xl sm:text-3xl mb-4">“Than 80% of artists”</h2>
        <p className="font-serif text-lg leading-relaxed text-ink">
          An artist is compared with every artist in the archive who has a full page (25 songs or more); a song
          with every song in the archive. “Faster than 80% of artists” means four in five of them have a lower
          figure. The median artist is the one in the middle: half sit above, half below. On the rule beside each
          figure, the tick is that median and the dot is the artist.
        </p>
      </section>

      <section className="mt-12 border-t border-rule-strong pt-8">
        <h2 className="display text-2xl sm:text-3xl mb-4">What the numbers can’t say</h2>
        <p className="font-serif text-lg leading-relaxed text-ink">
          These are counts of text, not judgements of quality. They don’t hear melody, delivery or meaning, and
          they can’t tell a quoted line from an original one. The essays in the journal are interpretation, and
          say so.
        </p>
      </section>

      <section className="mt-12 border-t border-rule-strong pt-8">
        <h2 className="display text-2xl sm:text-3xl mb-4">Corrections and contact</h2>
        <p className="font-serif text-lg leading-relaxed text-ink">
          Spotted a wrong song in a catalogue, a bad figure, or something worth a closer read? Open an issue on{" "}
          <a
            href="https://github.com/DavidCvetkovski/LyricStats/issues"
            className="underline decoration-rule-strong underline-offset-4 hover:text-accent"
          >
            GitHub
          </a>
          . LyricStats is an independent project by David Cvetkovski. To cite a figure, link the page it is on
          and give the date you read it: catalogues are cleaned and recounted from time to time.
        </p>
        <p className="mt-8">
          <Link href="/" className="pill">Find an artist →</Link>
        </p>
      </section>
    </article>
  );
}
