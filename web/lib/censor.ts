/**
 * Slurs are shown with their middle letters starred, the way a newspaper
 * would print them. The counts stay true; only the display changes. Ordinary
 * swearing is left as sung.
 */
const SLURS = /\b(nigg(?:a|as|az|er|ers|ah|uh)|fagg?ots?|fags?|retards?|chinks?|spics?|kikes?|dykes?|trann(?:y|ies))\b/giu;

function star(word: string): string {
  if (word.length <= 2) return word;
  return word[0] + "*".repeat(word.length - 2) + word[word.length - 1];
}

export function censor(text: string): string {
  return text.replace(SLURS, (m) => star(m));
}
