import type { Signature } from "@/lib/types";

const LANGUAGES: Record<string, string> = {
  en: "English",
  bs: "Bosnian, Croatian or Serbian",
  sc: "Serbian",
  es: "Spanish",
  pt: "Portuguese",
  fr: "French",
  de: "German",
  it: "Italian",
  ru: "Russian",
  uk: "Ukrainian",
  tr: "Turkish",
  pl: "Polish",
  nl: "Dutch",
  sv: "Swedish",
  id: "Indonesian",
  ro: "Romanian",
  el: "Greek",
  ar: "Arabic",
  he: "Hebrew",
  th: "Thai",
  hi: "Hindi",
};

/**
 * The words that are theirs: recurring across the catalogue, rare among other
 * artists singing in the same language, most distinctive first. Counted in
 * songs, not uses, so a word shouted a hundred times in one song can't make
 * the list. This is the page's word section; the plain most-used list sits
 * folded away beneath it.
 */
export function SignatureWords({
  signature,
  by,
  songCount,
}: {
  signature: Signature;
  by: string;
  songCount: number;
}) {
  const rows = signature.words.slice(0, 10);
  if (!rows.length) return null;
  const language = LANGUAGES[signature.lang];
  const widest = Math.max(...rows.map(([, songs]) => songs));
  return (
    <section>
      <header className="max-w-3xl">
        <h3 className="display text-ink" style={{ fontSize: "clamp(2rem, 6vw, 3.25rem)" }}>
          The words that are theirs.
        </h3>
        <p className="mt-3 font-serif italic text-lg sm:text-xl text-ink-soft leading-relaxed">
          Words {by} keeps coming back to that most other {language ? `${language}-singing ` : ""}artists
          rarely use. The most distinctive comes first.
        </p>
      </header>
      <ol className="mt-8 border-t border-rule-strong">
        {rows.map(([word, songs, uses], i) => (
          <li
            key={word}
            className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:grid-cols-[3rem_minmax(0,14rem)_1fr_auto] items-center gap-x-4 sm:gap-x-6 gap-y-1 border-b border-rule py-3 sm:py-4"
          >
            <span className="figure text-base sm:text-lg tabular-nums text-ink-mute">{String(i + 1).padStart(2, "0")}</span>
            <span
              translate="no"
              className={`notranslate font-serif leading-tight break-words ${
                i === 0 ? "text-3xl sm:text-4xl italic text-accent" : "text-2xl sm:text-3xl text-ink"
              }`}
            >
              {word}
            </span>
            <span className="hidden sm:block h-px bg-rule-strong relative" aria-hidden>
              <span
                className={`absolute left-0 -top-px h-[3px] rounded-full ${i === 0 ? "bg-accent" : "bg-ink-mute/60"}`}
                style={{ width: `${(songs / widest) * 100}%` }}
              />
            </span>
            <span className="text-right text-sm text-ink-soft tabular-nums whitespace-nowrap">
              <b className="font-medium text-ink">{songs}</b> of {songCount} songs
              <span className="block text-[0.72rem] text-ink-mute">{uses.toLocaleString()} times</span>
            </span>
          </li>
        ))}
      </ol>
      {signature.quote && (
        <figure className="mt-8 max-w-2xl border-l-2 border-accent/50 pl-5">
          <blockquote translate="no" className="notranslate font-serif italic text-xl sm:text-2xl text-ink leading-snug">
            “{signature.quote.line}”
          </blockquote>
          <figcaption className="mt-2 smallcaps">
            {signature.quote.title}
            {signature.quote.times >= 3 ? ` · sung ${signature.quote.times} times` : ""}
          </figcaption>
        </figure>
      )}
    </section>
  );
}
