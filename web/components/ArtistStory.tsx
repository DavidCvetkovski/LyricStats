"use client";

import { censor } from "@/lib/censor";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { titleCase } from "@/lib/utils";
import type { ArtistStats, Signature } from "@/lib/types";
import { recurringWord } from "@/lib/artistEvidence";
import { songPath } from "@/lib/slug";
import { Count, Reveal } from "./EditorialMotion";

// ── Stat registry ────────────────────────────────────────────────────────────
// Each entry is a rankable dimension. The copy has two parts: a plain
// comparison that is always true, and a flourish that is only added when the
// artist sits far enough out (see FLOURISH_AT) for it to hold.

type StatDef = {
  key: string;
  percentileKey?: string; // key into stats.percentiles
  getValue: (s: ArtistStats) => number | undefined;
  format: (v: number) => string;
  unit: string;
  label: string | ((isHigh: boolean) => string); // editorial section name, dynamic based on rank
  /** "faster than 95% of artists": the comparison, with the bold word. */
  high: string;
  low: string;
  /** Said after the comparison only for the far ends of the scale. */
  highFlourish: string;
  lowFlourish: string;
  /** The ends of the comparison rule. */
  lowEnd: string;
  highEnd: string;
};

/** How far out an artist must sit (percent of artists on the other side) for the flourish. */
const FLOURISH_AT = 85;

const STAT_REGISTRY: StatDef[] = [
  {
    key: "avg_wpm",
    percentileKey: "avg_wpm",
    getValue: (s) => s.avg_wpm,
    format: (v) => `${Math.round(v)}`,
    unit: "words per minute",
    label: "The Flow",
    high: "delivers lyrics **faster** than",
    low: "takes their time, **slower** than",
    highFlourish: "a relentless pace",
    lowFlourish: "letting every word land",
    lowEnd: "slower",
    highEnd: "faster",
  },
  {
    key: "avg_ttr",
    percentileKey: "avg_ttr",
    getValue: (s) => s.avg_ttr,
    format: (v) => `${(v * 100).toFixed(0)}%`,
    unit: "of each song’s words are distinct",
    label: "The Vocabulary",
    high: "uses a **wider** vocabulary than",
    low: "keeps a **tighter** vocabulary than",
    highFlourish: "rarely repeating a word",
    lowFlourish: "the same words, turned over and over",
    lowEnd: "narrower",
    highEnd: "wider",
  },
  {
    key: "avg_words_per_song",
    percentileKey: "avg_words_per_song",
    getValue: (s) => s.avg_words_per_song,
    format: (v) => `${Math.round(v)}`,
    unit: "words in the average song",
    label: "The Output",
    high: "writes **more words** per song than",
    low: "writes **fewer words** per song than",
    highFlourish: "dense and maximalist",
    lowFlourish: "nothing wasted",
    lowEnd: "fewer",
    highEnd: "more",
  },
  {
    key: "avg_hook_share",
    percentileKey: "avg_hook_share",
    getValue: (s) => s.avg_hook_share,
    format: (v) => `${(v * 100).toFixed(0)}%`,
    unit: "of each song is the hook",
    label: "The Hook",
    high: "leans on the **hook** more than",
    low: "leans on the hook **less** than",
    highFlourish: "built to be sung back",
    lowFlourish: "the verse does the work",
    lowEnd: "less hook",
    highEnd: "more hook",
  },
  {
    key: "avg_rhyme",
    percentileKey: "avg_rhyme",
    getValue: (s) => s.avg_rhyme,
    format: (v) => `${(v * 100).toFixed(0)}%`,
    unit: "of lines rhyme",
    label: "The Rhyme",
    high: "rhymes **more** than",
    low: "rhymes **less** than",
    highFlourish: "line after line finds its echo",
    lowFlourish: "words chosen for meaning over sound",
    lowEnd: "less rhyme",
    highEnd: "more rhyme",
  },
  {
    key: "avg_repetition_ratio",
    percentileKey: "avg_repetition_ratio",
    getValue: (s) => s.avg_repetition_ratio,
    format: (v) => `${(v * 100).toFixed(0)}%`,
    unit: "of lines repeat an earlier one",
    label: "The Echo",
    high: "**repeats** lines more than",
    low: "repeats lines **less** than",
    highFlourish: "mantras, not verses",
    lowFlourish: "rarely saying the same thing twice",
    lowEnd: "less repeated",
    highEnd: "more repeated",
  },
  {
    key: "question_share",
    percentileKey: "question_share",
    getValue: (s) => s.question_share,
    format: (v) => `${(v * 100).toFixed(1)}%`,
    unit: "of lines are questions",
    label: (isHigh) => isHigh ? "The Interrogator" : "The Conviction",
    high: "asks **more questions** than",
    low: "asks **fewer questions** than",
    highFlourish: "always asking",
    lowFlourish: "statements, not questions",
    lowEnd: "fewer",
    highEnd: "more",
  },
  {
    key: "avg_word_length",
    percentileKey: "avg_word_length",
    getValue: (s) => s.avg_word_length,
    format: (v) => v.toFixed(1),
    unit: "letters in the average word",
    label: "The Weight",
    high: "uses **longer words** than",
    low: "uses **shorter words** than",
    highFlourish: "polysyllabic and deliberate",
    lowFlourish: "short and punchy",
    lowEnd: "shorter",
    highEnd: "longer",
  },
];

/** The share of artists on the far side of this one: 95 for "faster than 95%". */
function beats(stat: RankedStat): number {
  return Math.round(stat.isHigh ? stat.percentile : 100 - stat.percentile);
}

/** "Kendrick Lamar delivers lyrics **faster** than 95% of artists — a relentless pace." */
export function statSentence(stat: RankedStat, subject?: string): string {
  const pct = beats(stat);
  const verb = stat.isHigh ? stat.def.high : stat.def.low;
  const flourish = stat.isHigh ? stat.def.highFlourish : stat.def.lowFlourish;
  const base = `${verb} ${pct}% of artists`;
  const text = subject ? `${subject} ${base}` : base.replace(/^./, (c) => c.toUpperCase());
  return pct >= FLOURISH_AT ? `${text} — ${flourish}.` : `${text}.`;
}

// ── Interestingness scoring ──────────────────────────────────────────────────

type RankedStat = {
  def: StatDef;
  value: number;
  percentile: number; // 0–100, computed or estimated
  score: number;      // |percentile - 50|, higher = more interesting
  isHigh: boolean;    // above median?
};

function rankStats(stats: ArtistStats): RankedStat[] {
  const ranked: RankedStat[] = [];

  for (const def of STAT_REGISTRY) {
    const value = def.getValue(stats);
    if (value == null || value === 0) continue;

    // Only a percentile the corpus pass measured. Nothing is estimated from
    // a guessed median: an artist without percentiles gets the plain story.
    const measured = def.percentileKey ? stats.percentiles?.[def.percentileKey] : null;
    if (measured == null) continue;
    const percentile = measured;

    ranked.push({
      def,
      value,
      percentile,
      score: Math.abs(percentile - 50),
      isHigh: percentile >= 50,
    });
  }

  // Split into highs and lows, each sorted by extremity
  const highs = ranked.filter(r => r.isHigh).sort((a, b) => b.score - a.score);
  const lows = ranked.filter(r => !r.isHigh).sort((a, b) => b.score - a.score);

  // Pick top 2 positives + 1 negative (the "worst" stat)
  const result: RankedStat[] = [];
  result.push(...highs.slice(0, 2));
  if (lows.length > 0) {
    result.push(lows[0]);
  } else if (highs.length > 2) {
    result.push(highs[2]);
  }
  return result;
}

// ── Highlighted Text Helper ──────────────────────────────────────────────────

function HighlightedText({ text, isHero = false }: { text: string; isHero?: boolean }) {
  if (!text) return null;
  const parts = text.split(/\*\*(.*?)\*\*/g);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className={isHero ? "text-accent" : "text-ink font-medium"}>
            {part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
}

// ── The signature box ────────────────────────────────────────────────────────
// The word that is theirs: recurring across the catalogue and rarer among
// artists singing in the same language (scripts/build_signatures.py). Without
// a computed signature the box falls back to a plain frequency label.

export function SignatureBox({
  signature,
  fallback,
  artistName,
  songCount,
}: {
  signature?: Signature | null;
  fallback: [string, number] | null;
  artistName: string;
  songCount: number;
}) {
  if (!signature && !fallback) return null;
  const word = signature?.word ?? fallback![0];
  return (
    <div className="border border-rule-strong p-6 bg-paper-soft text-center w-full max-w-[280px] md:max-w-xs relative paper-grain shadow-sm">
      <div className="absolute inset-1 border border-dashed border-rule-strong/60 pointer-events-none" />
      <span className="smallcaps text-accent block mb-2">{signature ? "The signature" : "A recurring word"}</span>
      <div translate="no" className="notranslate font-serif italic text-4xl text-ink font-bold my-4 leading-none break-words">
        &ldquo;{censor(word)}&rdquo;
      </div>
      {signature ? (
        <p className="font-serif text-sm text-ink-soft leading-normal">
          in <strong className="font-sans font-bold text-ink">{signature.songs}</strong> of{" "}
          <strong className="font-sans font-bold text-ink">{songCount}</strong> songs
          <br />
          <strong className="font-sans font-bold text-ink">{signature.uses.toLocaleString()}</strong> times in all
        </p>
      ) : (
        <p className="font-serif text-sm text-ink-soft leading-normal">
          <strong className="font-sans font-bold text-ink">{fallback![1].toLocaleString()}</strong> recorded appearances
        </p>
      )}
      {signature?.quote && (
        <div className="mt-5 text-left border-l-2 border-accent/40 pl-4">
          <p translate="no" className="notranslate font-serif italic text-sm text-ink leading-relaxed mb-2">
            &ldquo;{censor(signature.quote.line).replace(/^./, (c) => c.toUpperCase())}&rdquo;
          </p>
          <Link
            href={songPath(artistName, signature.quote.title)}
            prefetch={false}
            className="text-[0.65rem] uppercase tracking-wider text-ink-soft font-sans font-semibold block hover:text-accent transition-colors"
          >
            — {signature.quote.title}
            {signature.quote.times >= 3 ? `, sung ${signature.quote.times} times` : ""}
          </Link>
        </div>
      )}
    </div>
  );
}

// ── Intersection observer (fires once) ───────────────────────────────────────

function useScrollReveal(threshold = 0.3) {
  const [revealed, setRevealed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setRevealed(true); },
      { threshold }
    );
    obs.observe(el);
    return () => obs.unobserve(el);
  }, [threshold]);

  return { ref, revealed };
}

const ROMAN = ["I", "II", "III", "IV", "V"];

type Align = "left" | "right";

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

/**
 * Where the artist sits among all artists: a rule from the low end to the
 * high end, the median marked and named, the artist marked with their rank.
 */
function Ruler({ stat, revealed }: { stat: RankedStat; revealed: boolean }) {
  const at = Math.max(2, Math.min(98, stat.percentile));
  const rank = Math.max(1, Math.min(99, Math.round(stat.percentile)));
  return (
    <figure className="mt-8 mb-2 w-full" aria-label={`${ordinal(rank)} percentile among all artists; the median artist sits at the 50th`}>
      <div className="relative h-10" aria-hidden>
        <span
          className="absolute -top-1 smallcaps text-[0.6rem] text-accent whitespace-nowrap -translate-x-1/2 transition-all duration-1000 ease-out"
          style={{ left: revealed ? `${at}%` : "50%", opacity: revealed ? 1 : 0 }}
        >
          {ordinal(rank)}
        </span>
        <div
          className="absolute left-0 right-0 top-6 h-px bg-rule-strong"
        />
        <div className="absolute top-[1.3rem] w-px h-3 bg-ink-mute" style={{ left: "50%" }} />
        <div
          className="absolute top-[1.05rem] h-4 w-4 -ml-2 rounded-full border-[3px] border-paper bg-accent transition-all duration-1000 ease-out"
          style={{ left: revealed ? `${at}%` : "50%", opacity: revealed ? 1 : 0 }}
        />
      </div>
      <figcaption className="grid grid-cols-3 text-[0.62rem] uppercase tracking-[0.14em] text-ink-mute" aria-hidden>
        <span className="text-left">← {stat.def.lowEnd}</span>
        <span className="text-center">median artist</span>
        <span className="text-right">{stat.def.highEnd} →</span>
      </figcaption>
    </figure>
  );
}

type CardProps = {
  stat: RankedStat;
  index: number;
  isHero?: boolean;
  artistName?: string;
  align?: Align;
  /** The signature box, set beside the hero card. */
  aside?: ReactNode;
};

/**
 * One figure: the artist's own value large, what it measures beneath it, the
 * rule showing where that sits among all artists, and the comparison in words.
 */
function StatCard({ stat, index, isHero, artistName, align = "left", aside }: CardProps) {
  const { ref, revealed } = useScrollReveal(0.25);
  const fontSize = ["clamp(4rem, 15vw, 8rem)", "clamp(3rem, 12vw, 6rem)", "clamp(2.75rem, 10vw, 5rem)"][index] ?? "clamp(2.75rem, 10vw, 5rem)";
  const label = typeof stat.def.label === "function" ? stat.def.label(stat.isHigh) : stat.def.label;
  // Figures are there from the first paint (a screenshot never catches a
  // blank card); only the dot on the rule moves into place.
  const fade = (delay: number) => ({ transitionDelay: `${delay}ms` });

  const body = (
    <div className={align === "right" ? "md:text-right" : "text-left"}>
      {isHero && artistName && (
        <h3
          className="font-serif italic text-2xl sm:text-3xl lg:text-4xl text-ink leading-relaxed max-w-4xl mb-12 sm:mb-16 transition-all duration-1000 ease-out"
          style={fade(0)}
        >
          <HighlightedText text={statSentence(stat, titleCase(artistName))} isHero />
        </h3>
      )}
      <p className="smallcaps text-ink-mute mb-4 transition-all duration-700" style={fade(isHero ? 300 : 0)}>
        {ROMAN[index]}. {label}
      </p>
      <div className="figure text-ink transition-all duration-1000 ease-out" style={{ fontSize, lineHeight: 1, ...fade(isHero ? 400 : 150) }}>
        {stat.def.format(stat.value)}
      </div>
      <p className="font-serif italic text-lg sm:text-xl text-ink-soft mt-2 transition-all duration-700" style={fade(isHero ? 500 : 250)}>
        {stat.def.unit}
      </p>
      <div className={`max-w-md ${align === "right" ? "md:ml-auto" : ""}`}>
        <Ruler stat={stat} revealed={revealed} />
      </div>
      {!isHero && (
        <p className={`font-serif text-base sm:text-lg text-ink-soft mt-5 max-w-xl transition-all duration-700 ${align === "right" ? "md:ml-auto" : ""}`} style={fade(600)}>
          <HighlightedText text={statSentence(stat)} />
        </p>
      )}
    </div>
  );

  return (
    <div ref={ref} className={`max-w-4xl mx-auto ${["py-12 sm:py-16", "py-12 sm:py-16", "py-10 sm:py-14"][index] ?? "py-10 sm:py-14"}`}>
      {isHero && aside ? (
        <div className="grid md:grid-cols-[1fr_280px] gap-8 md:gap-12 items-center">
          {body}
          <div className="flex justify-center md:justify-end transition-all duration-1000 ease-out" style={fade(600)}>
            {aside}
          </div>
        </div>
      ) : (
        body
      )}
    </div>
  );
}

/** One figure in the band: value, what it measures, the rule, the comparison. */
function CompactFigure({ stat, index }: { stat: RankedStat; index: number }) {
  const { ref, revealed } = useScrollReveal(0.25);
  const label = typeof stat.def.label === "function" ? stat.def.label(stat.isHigh) : stat.def.label;
  return (
    <div ref={ref}>
      <p className="smallcaps text-ink-mute mb-3">
        {ROMAN[index]}. {label}
      </p>
      <div className="figure text-ink" style={{ fontSize: "clamp(3rem, 7vw, 4.5rem)", lineHeight: 1 }}>
        {stat.def.format(stat.value)}
      </div>
      <p className="font-serif italic text-lg text-ink-soft mt-2">{stat.def.unit}</p>
      <Ruler stat={stat} revealed={revealed} />
      <p className="font-serif text-base text-ink-soft mt-4">
        <HighlightedText text={statSentence(stat)} />
      </p>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

type Props = {
  artistName: string;
  stats: ArtistStats;
  /** From the corpus pass; the box falls back to a frequency label without it. */
  signature?: Signature | null;
  /** The signature box beside the first figure; off when the page leads with the signature words. */
  withSignatureBox?: boolean;
};

export function ArtistStory({ artistName, stats, signature = null, withSignatureBox = true }: Props) {
  const top3 = rankStats(stats);
  const ALIGNS: Align[] = ["left", "right", "left"];
  const aside = withSignatureBox && (
    <SignatureBox
      signature={signature}
      fallback={recurringWord(stats)}
      artistName={artistName}
      songCount={stats.song_count}
    />
  );

  // Artists imported without corpus percentiles (the Genius seeds) get the
  // figures without the "than X% of artists" claims.
  if (top3.length < 3) return <PlainStory artistName={artistName} stats={stats} aside={aside} />;

  // With the signature words leading the page, the figures follow as one
  // band: the strongest claim as a sentence, then three figures side by side.
  if (!withSignatureBox) {
    return (
      <section className="mt-14 sm:mt-20 mb-16 sm:mb-20" aria-label="In figures">
        <p className="smallcaps mb-5">In figures</p>
        <h3 className="font-serif italic text-2xl sm:text-3xl lg:text-4xl text-ink leading-snug max-w-4xl">
          <HighlightedText text={statSentence(top3[0], titleCase(artistName))} isHero />
        </h3>
        <div className="mt-10 grid gap-12 md:grid-cols-3 md:gap-10 border-t border-rule-strong pt-8">
          {top3.map((stat, i) => (
            <CompactFigure key={stat.def.key} stat={stat} index={i} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="mt-16 mb-20 divide-y divide-rule">
      {top3.map((stat, i) => (
        <StatCard
          key={stat.def.key}
          stat={stat}
          index={i}
          isHero={i === 0}
          artistName={i === 0 ? artistName : undefined}
          align={ALIGNS[i]}
          aside={aside}
        />
      ))}
    </div>
  );
}


// ── The plain story: figures without rankings ────────────────────────────────

function PlainStory({ artistName, stats, aside }: { artistName: string; stats: ArtistStats; aside: ReactNode }) {
  const cards = [
    {
      label: "The Output",
      value: stats.avg_words_per_song,
      suffix: "",
      unit: "words in the average song",
      copy: (
        <>
          {artistName} fills an average song with{" "}
          <em className="text-accent">{Math.round(stats.avg_words_per_song).toLocaleString()} words.</em> A
          catalogue of {stats.song_count.toLocaleString()} songs, read one page at a time.
        </>
      ),
      note: "The mean word count of the indexed songs. Longer does not necessarily mean faster.",
    },
    {
      label: "The Vocabulary",
      value: stats.avg_ttr * 100,
      suffix: "%",
      unit: "mean word variety",
      copy: (
        <>
          For every hundred words, about{" "}
          <em className="text-accent">{Math.round(stats.avg_ttr * 100)} are distinct</em> in the average
          song.
        </>
      ),
      note: "Distinct words divided by total words, per song and then averaged. Shorter songs tend to score higher.",
    },
    {
      label: "The Echo",
      value: stats.avg_repetition_ratio * 100,
      suffix: "%",
      unit: "mean repeated-line share",
      copy: (
        <>
          About <em className="text-accent">{Math.round(stats.avg_repetition_ratio * 100)} in every hundred lines</em>{" "}
          repeat an earlier line in the average song.
        </>
      ),
      note: "Extra appearances of identical lines, averaged per song. Text repetition, not chorus length.",
    },
  ].filter((c) => Number.isFinite(c.value));

  return (
    <div className="mt-16 mb-20 divide-y divide-rule">
      {cards.map((card, i) => (
        <Reveal key={card.label} className={`py-14 sm:py-20 max-w-4xl mx-auto ${i === 1 ? "md:text-right" : ""}`}>
          <div className={i === 0 && aside ? "grid md:grid-cols-[1fr_280px] gap-10 items-center" : ""}>
            <div>
              <h3 className="font-serif italic text-2xl sm:text-3xl lg:text-4xl leading-relaxed mb-10">{card.copy}</h3>
              <p className="smallcaps mb-5">
                {ROMAN[i]}. {card.label}
              </p>
              <div className="figure text-ink" style={{ fontSize: "clamp(5rem, 17vw, 10rem)" }}>
                <Count value={card.value} suffix={card.suffix} />
              </div>
              <p className="font-serif text-xl italic text-ink-soft mt-3">{card.unit}</p>
              <div className="h-px bg-rule-strong my-7" />
              <p className={`text-sm text-ink-mute leading-relaxed max-w-lg ${i === 1 ? "md:ml-auto" : ""}`}>{card.note}</p>
            </div>
            {i === 0 && aside && <div className="flex justify-center md:justify-end">{aside}</div>}
          </div>
        </Reveal>
      ))}
    </div>
  );
}
