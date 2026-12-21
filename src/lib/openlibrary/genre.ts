// Guesses one of our 21 genres (the slugs seeded in the `genres` table) from the
// "subjects" Open Library lists for a book. Subjects are free text: sometimes
// tidy library headings ("FICTION / Mystery & Detective / General"), sometimes
// odd keywords ("clownrewolves"), often in several languages. So this is a
// careful guess, not a fact: when nothing is convincing it returns null and
// the genre stays empty for the reader to choose. Pure functions, no network.

type Rule = {
  slug: string;
  /**
   * Each pattern that matches a subject scores its weight (a subject counts once per genre, at its best weight).
   * Weight 3 is a strong signal ("Fantasy", "Mystery & Detective"). Lower weights are hints: together they
   * can add at most WEAK_CAP, so a pile of loose keywords alone never decides a genre.
   */
  patterns: [RegExp, number][];
  /** Non-fiction genres lose half their score when the book is clearly fiction ("Philosophy" inside a novel's keywords). */
  nonFiction?: boolean;
};

// Listed in priority order: on a tie, the earlier genre wins.
const RULES: Rule[] = [
  { slug: "science-fiction", patterns: [[/science fiction|sci fi|scifi|dystopi|space opera|time travel|cyberpunk|extraterrestrial|alien invasion/, 3]] },
  { slug: "fantasy", patterns: [[/fantasy/, 3], [/\b(wizards?|witches|dragons?|magic|elves|dwarves|hobbits?|sorcer\w*|enchant\w*|mythical)\b/, 1]] },
  { slug: "horror", patterns: [[/horror|ghost stor|haunted|vampires?|zombies?|occult|gothic fiction|werewol/, 3], [/\b(ghosts?|monsters?|demons?|supernatural)\b/, 1]] },
  { slug: "mystery", patterns: [[/mystery|detective|whodunit|crime fiction|murder|sleuth/, 3]] },
  { slug: "thriller", patterns: [[/thriller|suspense|espionage|\bspy\b|\bspies\b/, 3]] },
  { slug: "romance", patterns: [[/\bromance\b|\bromantic\b/, 3], [/love stor|\b(courtship|love)\b/, 1]] },
  { slug: "historical-fiction", patterns: [[/historical fiction|fiction.*historical|historical.*fiction|historical (novel|romance)/, 3]] },
  { slug: "literary-fiction", patterns: [[/literary fiction|literary novel/, 3]] },
  { slug: "young-adult", patterns: [[/young adult|\bya\b|teen(age)?s?\b|coming of age/, 3]] },
  { slug: "childrens", patterns: [[/children s|childrens|picture book|toy and movable|bedtime|nursery|early reader/, 3], [/\bjuvenile\b/, 2]] },
  { slug: "memoir", patterns: [[/memoir|autobiograph|personal narrative/, 3]], nonFiction: true },
  { slug: "biography", patterns: [[/biograph/, 3]], nonFiction: true },
  { slug: "self-help", patterns: [[/self help|self improvement|personal growth|self actuali[sz]ation|motivation|personal development|time management/, 3], [/\b(habits?|success|happiness|mindfulness)\b/, 2]], nonFiction: true },
  { slug: "business", patterns: [[/business|economics|entrepreneur|invest|finance|financial|management|marketing|leadership|startup/, 3]], nonFiction: true },
  { slug: "philosophy", patterns: [[/philosoph|stoic|\bethics\b|metaphysic|existential|epistemolog/, 3]], nonFiction: true },
  { slug: "religion-spirituality", patterns: [[/religio|spiritual|theolog|christian|\bbible\b|islam|buddhis|hindu|prayer|\bgod\b|sacred/, 3]], nonFiction: true },
  { slug: "science", patterns: [[/physics|biology|chemistry|astronomy|astrophysics|cosmology|mathematic|neuroscien|evolution|genetic|ecolog|natural history|life sciences|popular science|big bang|black holes|\bbrain\b/, 3], [/\bscience\b(?! fiction)|scientific|psycholog/, 2]], nonFiction: true },
  { slug: "history", patterns: [[/\bhistory\b|world war/, 3], [/\bhistorical\b|ancient|medieval|civili[sz]ation|revolution|empire/, 2]], nonFiction: true },
  { slug: "poetry", patterns: [[/poetry|\bpoems?\b|poets|\bverse\b|sonnets?/, 3]], nonFiction: true },
];

const MIN_SCORE = 3;
const STRONG = 3;
const WEAK_CAP = 2;

/** Lowercase, drop accents and punctuation so "FICTION / Mystery & Detective" and "science-fiction" compare simply. */
function normalise(subject: string): string {
  return subject
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/['’`]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** The most likely genre slug for these Open Library subjects, or null if none is convincing. */
export function guessGenreSlug(subjects: unknown): string | null {
  if (!Array.isArray(subjects)) return null;
  // Cap the work: a few hundred short strings is plenty to judge a book.
  const list = subjects
    .filter((s): s is string => typeof s === "string" && s.length > 0 && s.length <= 200)
    .slice(0, 300)
    .map(normalise)
    .filter((s) => s.length > 0 && !/^(nyt|award) /.test(s));
  if (list.length === 0) return null;

  // "Non-Fiction" contains the word "fiction", so take it out before looking for fiction.
  const isFiction = list.some((s) => /\b(fiction|novels?|stories)\b/.test(s.replace(/non ?fiction/g, "")));

  let best: { slug: string; score: number } | null = null;
  for (const rule of RULES) {
    let strong = 0;
    let weak = 0;
    for (const subject of list) {
      let hit = 0;
      for (const [pattern, weight] of rule.patterns) if (hit < weight && pattern.test(subject)) hit = weight;
      if (hit >= STRONG) strong += hit;
      else weak += hit;
    }
    let score = strong + Math.min(weak, WEAK_CAP);
    if (rule.nonFiction && isFiction) score /= 2;
    if (score >= MIN_SCORE && (best === null || score > best.score)) best = { slug: rule.slug, score };
  }
  if (best) return best.slug;
  // Clearly fiction but nothing more specific.
  return isFiction ? "fiction" : null;
}
