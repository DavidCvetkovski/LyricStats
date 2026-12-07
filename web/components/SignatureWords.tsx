import { censor } from "@/lib/censor";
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
  const [lead, ...rest] = signature.words.slice(0, 10);
  if (!lead) return null;
  const language = LANGUAGES[signature.lang];
  const quote = signature.quote && signature.quote.line ? signature.quote : null;
  return (
    <section aria-labelledby="theirs-heading">
      <p id="theirs-heading" className="smallcaps text-accent">The words that are theirs</p>
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 items-start">
        <div>
          <p
            translate="no"
            className="notranslate display italic text-accent leading-none break-words"
            style={{ fontSize: "clamp(3.5rem, 12vw, 7.5rem)" }}
          >
            {censor(lead[0])}
          </p>
          <p className="mt-5 font-serif text-xl sm:text-2xl text-ink-soft">
            in <b className="font-medium text-ink">{lead[1]}</b> of {songCount} songs,{" "}
            <b className="font-medium text-ink">{lead[2].toLocaleString()}</b> times in all
          </p>
          {quote && (
            <figure className="mt-7 max-w-xl border-l-2 border-accent/50 pl-5">
              <blockquote translate="no" className="notranslate font-serif italic text-xl sm:text-2xl text-ink leading-snug">
                “{censor(quote.line).replace(/^./, (c) => c.toUpperCase())}”
              </blockquote>
              <figcaption className="mt-2 smallcaps">
                {quote.title}
                {quote.times >= 3 ? ` · sung ${quote.times} times` : ""}
              </figcaption>
            </figure>
          )}
          <p className="mt-7 max-w-xl text-sm leading-relaxed text-ink-mute">
            Words {by} keeps coming back to that most other {language ? `${language}-singing ` : ""}artists
            rarely use, most distinctive first. Each counts the songs it appears in, so one chorus can’t
            carry a word onto the list.
          </p>
        </div>
        {rest.length > 0 && (
          <div>
            <p className="smallcaps mb-3">And {rest.length === 1 ? "one more" : `${rest.length} more`}</p>
            <ol className="grid sm:grid-cols-2 gap-x-8 border-t border-rule-strong">
              {rest.map(([word, songs], i) => (
                <li key={word} className="flex items-baseline gap-3 border-b border-rule py-3">
                  <span className="figure text-sm tabular-nums text-ink-mute w-6">{String(i + 2).padStart(2, "0")}</span>
                  <span translate="no" className="notranslate font-serif text-2xl text-ink leading-tight break-words min-w-0 flex-1">
                    {censor(word)}
                  </span>
                  <span className="text-sm text-ink-mute tabular-nums whitespace-nowrap">
                    {songs} {songs === 1 ? "song" : "songs"}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
