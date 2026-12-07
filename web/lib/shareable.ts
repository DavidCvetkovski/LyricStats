/**
 * Words that never go on a card or a headline someone will post: slurs
 * always, and the strongest profanity. Matched on the word's start so
 * spellings and plurals are caught. The full readings still show them.
 */
const BLOCKED = [
  /^nigg/, /^nigga/, /^niggu/, /^fag/, /^faggot/, /^retard/, /^chink/, /^spic$/, /^spics$/, /^kike/,
  /^tranny/, /^dyke/, /^wetback/, /^gook/, /^coon$/, /^coons$/,
  /^fuck/, /^motherfuck/, /^shit/, /^bitch/, /^cunt/, /^pussy/, /^dick$/, /^dicks$/, /^cock$/, /^whore/, /^hoe$/, /^hoes$/,
];

export function shareable(word: string | null | undefined): boolean {
  if (!word) return false;
  const w = word.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "");
  return !!w && !BLOCKED.some((re) => re.test(w));
}
