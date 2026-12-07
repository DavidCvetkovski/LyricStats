import type { Metadata } from "next";
import Link from "next/link";
import { Count, Reveal } from "@/components/EditorialMotion";
import { SITE_URL } from "@/lib/site";
import { songPath } from "@/lib/slug";
import data from "@/content/issues/03.json";

/**
 * Issue 03. Spotify Wrapped 2026's global top ten artists, read through the
 * LyricStats catalogues. Every lyric figure comes from the snapshot in
 * web/content/issues/03.json (pulled from the live API on 7 December 2026);
 * sources and caveats are in docs/issue-03.md.
 */

const wrapped =
  "https://www.musicbusinessworldwide.com/spotify-wrapped-2026-bad-bunny-is-the-platforms-most-streamed-artist-globally-for-a-record-fifth-time-with-over-19-5bn-streams/";

const TITLE = "The talkers at the top";
const DESCRIPTION =
  "Spotify’s most-streamed artists of 2026, read line by line. The two biggest acts in the world are the two who repeat themselves least.";

export const metadata: Metadata = {
  title: `Issue 03 · ${TITLE}`,
  description: DESCRIPTION,
  alternates: { canonical: "/issues/03" },
  openGraph: { title: `Issue 03 · ${TITLE}`, description: DESCRIPTION, url: "/issues/03", type: "article" },
};

const articleData = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: TITLE,
  description: DESCRIPTION,
  image: [`${SITE_URL}/opengraph-image`],
  datePublished: "2026-12-08",
  author: { "@id": `${SITE_URL}/#organization` },
  publisher: { "@id": `${SITE_URL}/#organization` },
  mainEntityOfPage: `${SITE_URL}/issues/03`,
};

const top = data.wrapped_top_10;
const archive = data.archive_medians;
const album = data.album_of_the_year;
const song = data.song_of_the_year;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const artistHref = (name: string) => `/artist?name=${encodeURIComponent(name)}`;
const byRepetition = [...top].sort((a, b) => a.median_repetition - b.median_repetition);
const LADDER_MAX = 0.45;

export default function IssueThree() {
  return (
    <article className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
      <Link href="/issues" className="issue-breadcrumb">← All issues</Link>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleData) }} />

      <header className="border-b-4 border-double border-rule-strong pb-10">
        <div className="smallcaps flex justify-between flex-wrap gap-3">
          <span className="text-accent">Issue 03 · The year, wrapped</span>
          <span>8 December 2026</span>
        </div>
        <h1 className="display leading-[.98] mt-8 max-w-5xl" style={{ fontSize: "clamp(3.4rem,9vw,7rem)" }}>
          The talkers<br className="hidden sm:block" /> at the <em className="text-accent">top.</em>
        </h1>
        <p className="font-serif italic text-xl sm:text-3xl leading-relaxed text-ink-soft max-w-3xl mt-8">
          Pop is supposed to win by saying one thing until you can’t forget it. The two most-streamed artists of 2026 won by
          saying more than anyone else.
        </p>
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-6 sm:gap-x-0 sm:divide-x sm:divide-[var(--rule-strong)]">
          {[
            ["10", "most-streamed artists, read"],
            ["2,655", "songs in their catalogues"],
            ["1,109,130", "words counted"],
            ["19%", "of a typical Drake or Bad Bunny song repeats"],
          ].map(([n, label]) => (
            <div key={label} className="sm:px-6 first:pl-0 last:pr-0">
              <p className="figure display text-3xl sm:text-4xl text-accent">{n}</p>
              <p className="smallcaps mt-1 leading-snug">{label}</p>
            </div>
          ))}
        </div>
      </header>

      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-12 lg:gap-20 mt-12">
        <div className="font-serif text-lg leading-[1.85] text-ink-soft space-y-7">
          <p className="dropcap">
            On the 2nd of December, Spotify told the world what it had been listening to. Bad Bunny was the most-streamed
            artist on the planet for a record fifth time, with more than 19.5 billion streams. Behind him came Drake, Taylor
            Swift, The Weeknd, BTS, Justin Bieber, Bruno Mars, Ariana Grande, Arijit Singh and Michael Jackson.{" "}
            <a className="reading-link" href={wrapped} target="_blank" rel="noopener noreferrer">The announcement ↗</a>
          </p>
          <p>
            A list like that is usually read as a list of voices, or of moments, or of marketing budgets. We read it as a list
            of writers. All ten catalogues are already in our archive, so we pulled every one of them, 2,655 songs and just
            over a million words, and asked the simplest question this publication knows how to ask: how often does a song
            say the same thing twice?
          </p>

          <h2 className="display text-4xl text-ink pt-5">The rule everyone knows</h2>
          <p>
            Our measure is blunt on purpose. Take every line in a song, count how many are exact repeats of a line already
            sung, and divide. A song that is all chorus scores high; a song that never looks back scores zero. Across a sample
            of 1.4 million songs from the archive, the typical song repeats <strong>{pct(archive.repetition_ratio)}</strong>{" "}
            of its lines.
          </p>
          <p>
            Most of the year’s top ten sit right where you would expect a hit-maker to sit, at or above that line. The Weeknd, at 25%, is the only one of the rest to sit clearly below it. Taylor
            Swift’s median song repeats 30% of its lines. Justin Bieber’s, 31%. Ariana Grande, 33%. Bruno Mars and Michael
            Jackson, 35% each. Arijit Singh, whose film songs are built to be sung back in a cinema, 38%, and nearly half of
            his songs repeat at least two lines in every five. This is the pop rule working as designed: find the line, then
            make sure nobody can get away from it.
          </p>

          <blockquote className="font-serif text-3xl sm:text-4xl italic leading-snug text-ink border-y border-rule-strong py-8 my-10">
            Most of the ten lean on the hook.<br />The two at the top barely touch it.
          </blockquote>

          <h2 className="display text-4xl text-ink pt-4">The exception is the top of the list</h2>
          <p>
            Number one and number two break the rule, and they break it the same way. Bad Bunny’s median song repeats 19% of
            its lines. So does Drake’s. Only 3% of Bad Bunny’s songs repeat as much as 40% of their lines, against 46% of
            Arijit Singh’s. They are not just less repetitive than their neighbours on the chart; they are less repetitive than
            the typical song in the archive, by more than a third.
          </p>
          <p>
            They also simply say more. Drake’s median song runs {top[1].median_words} words and Bad Bunny’s{" "}
            {Math.round(top[0].median_words)}, where the archive’s typical song runs {archive.word_count}. They say it faster
            (Drake averages {Math.round(top[1].avg_wpm)} words a minute on a timed lyric, Bad Bunny{" "}
            {Math.round(top[0].avg_wpm)}, Arijit Singh {Math.round(top[8].avg_wpm)}) and, with Justin Bieber, they start soonest: the first word of a
            Bad Bunny song lands about seven seconds in, where Michael Jackson and Arijit Singh make you wait twenty. Less than a
            fifth of either man’s lines live inside the song’s main hook, the lowest share in the top ten.
          </p>
          <p>
            None of this is a verdict on quality. A chorus that repeats is a craft, not a shortcut, and the Michael Jackson
            catalogue is the proof. But it does mean the most popular music of 2026 was not, at the very top, the most
            repetitive. The biggest two acts in the world talk.
          </p>

          <h2 className="display text-4xl text-ink pt-4">The album that kept moving</h2>
          <p>
            The year’s most-streamed album makes the point at full length. <em>{album.title}</em> holds{" "}
            {album.total_words.toLocaleString("en-GB")} words across its {album.tracks_matched} tracks, and its median track
            repeats just {pct(album.median_repetition)} of its lines, lower even than Bad Bunny’s own career. Seven of the
            seventeen repeat less than 15%. “PERFuMITO NUEVO” repeats 4%. “NUEVAYoL,” the opener, runs 918 words and still
            only repeats a quarter of its lines. Only one song on the record, “BAILE INoLVIDABLE,” climbs above the archive’s
            typical repetition, and it is the one built for a dance floor.
          </p>
          <p>
            And then there is the song of the year. Spotify’s most-streamed track of 2026, Djo’s “End of Beginning,” is{" "}
            {song.word_count} words long, with {song.unique_words} different ones: shorter than the archive’s typical song,
            and less than half the length of a Bad Bunny album track. The year’s biggest album talked. Its biggest single said
            one thing, and let people sing it back to themselves for twelve months.
          </p>

          <h2 className="display text-4xl text-ink pt-4">What a list can’t tell you</h2>
          <p>
            Two artists are not a law. Drake and Bad Bunny both come out of traditions, rap and reggaetón, where the verse is
            the main event, and they are both long-career artists whose catalogues hold hundreds of deep cuts that never needed
            to be singles. Streams reward the size of a catalogue as much as the shape of a song. What the numbers show is
            narrower and, we think, more interesting: the habit of the hook did not decide the top of the list this year.
          </p>
          <p>
            Every figure here opens into a full catalogue. Start with the one you think you know, and check how often it says
            the same thing twice.
          </p>
          <div className="flex gap-3 flex-wrap border-t border-rule pt-7">
            <Link className="pill" prefetch={false} href={artistHref("Bad Bunny")}>Read Bad Bunny →</Link>
            <Link className="pill" prefetch={false} href={artistHref("Drake")}>Read Drake →</Link>
            <Link className="pill pill-ghost" prefetch={false} href="/artist">Read any artist →</Link>
          </div>
        </div>

        <aside className="space-y-10">
          <Reveal className="border-y border-rule-strong py-7">
            <p className="smallcaps">The repetition ladder</p>
            <p className="font-serif italic text-lg mt-3 text-ink-soft">Median share of a song’s lines that repeat, by artist.</p>
            <ol className="mt-6 space-y-3">
              {byRepetition.map((a) => (
                <li key={a.artist}>
                  <Link prefetch={false} href={artistHref(a.artist)} className="group block">
                    <div className="flex justify-between text-sm">
                      <span className="group-hover:text-accent">
                        <span className="figure text-ink-mute mr-2">{String(a.rank).padStart(2, "0")}</span>
                        {a.artist}
                      </span>
                      <span className="figure text-ink">{pct(a.median_repetition)}</span>
                    </div>
                    <div className="relative mt-1 h-2 bg-rule" aria-hidden>
                      <span
                        className={`absolute inset-y-0 left-0 ${a.rank <= 2 ? "bg-accent" : "bg-ink"}`}
                        style={{ width: `${(a.median_repetition / LADDER_MAX) * 100}%` }}
                      />
                      <span
                        className="absolute -inset-y-1 w-px bg-ink-mute"
                        style={{ left: `${(archive.repetition_ratio / LADDER_MAX) * 100}%` }}
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
            <p className="text-xs leading-relaxed text-ink-mute mt-5">
              The thin rule marks the archive’s typical song ({pct(archive.repetition_ratio)}). Number in front: Spotify Wrapped
              2026 global rank.
            </p>
          </Reveal>

          <Reveal className="border border-rule-strong p-6 sm:p-8">
            <p className="smallcaps">Words in a typical song</p>
            <p className="figure text-accent mt-6" style={{ fontSize: "clamp(4rem,8vw,6rem)" }}>
              <Count value={top[1].median_words} />
            </p>
            <p className="font-serif italic text-xl mt-3">Drake’s median song</p>
            <div className="mt-6 space-y-2 text-sm">
              {[
                ["Bad Bunny", Math.round(top[0].median_words)],
                ["Taylor Swift", top[2].median_words],
                ["The archive", archive.word_count],
              ].map(([k, v]) => (
                <p key={k} className="flex justify-between border-b border-rule pb-2"><span>{k}</span><span className="figure">{v}</span></p>
              ))}
            </div>
          </Reveal>

          <section>
            <p className="smallcaps border-b border-rule-strong pb-4">Two songs of the year</p>
            {[
              ["The album’s quietest echo", "Bad Bunny", "PERFuMITO NUEVO", "350 words · 4% repeated"],
              ["The year’s top track", "Djo", "End of Beginning", `${song.word_count} words · ${pct(song.repetition_ratio)} repeated`],
            ].map(([why, a, t, figs]) => (
              <Link prefetch={false} key={t} href={songPath(a, t)} className="block py-5 border-b border-rule hover:text-accent">
                <p className="smallcaps text-ink-mute">{why}</p>
                <p className="display text-3xl mt-2">{t} →</p>
                <p className="font-serif italic mt-2">{a} · {figs}</p>
              </Link>
            ))}
          </section>

          <section className="text-sm text-ink-mute leading-relaxed">
            <h2 className="smallcaps text-ink mb-4">How we counted</h2>
            <p>
              The chart is Spotify’s published Wrapped 2026 ranking; Spotify gave a stream count only for Bad Bunny. Lyric
              figures are from the LyricStats catalogues as they stood on 7 December 2026. Catalogues are capped at 500 songs
              and are not complete discographies. Repetition counts exact repeated lines, so it reads every language the same
              way, but a line in Hindi or Korean is not the same unit as a line in English or Spanish.
            </p>
            <p className="mt-4">
              Album figures cover the seventeen tracks of <em>{album.title}</em> as transcribed in the archive. No claim here
              says why anyone pressed play.
            </p>
          </section>

          <Link href="/issues/02" className="block border-t border-rule-strong pt-6">
            <span className="smallcaps">From the archive · Issue 02</span>
            <span className="display text-2xl block mt-3">The hit that wouldn’t stay in 2012 →</span>
          </Link>
        </aside>
      </div>
    </article>
  );
}
