// rules.js — the RULE CARDS, the twist that makes WORDLINK a game.
// Every 5 chained words the level rises and a new rule card takes over: the
// card changes what counts as a legal word, so the player must rethink what
// to play next. A card is only dealt when at least 3 words in the book can
// satisfy it from the current required letter, so a round can never deadlock.
import { WORDS_BY_LETTER } from "./words.js";
import { shuffle } from "./prng.js";

export const RULE_CARDS = [
  {
    id: "free",
    name: "OPEN ROAD",
    tag: "ANY WORD",
    desc: "Any real word in the book counts. Chain on!",
    tip: "Any word works — build the chain.",
    test: () => true,
  },
  {
    id: "long",
    name: "LONG HAUL",
    tag: "6+ LETTERS",
    desc: "Only words of 6 letters or more count.",
    tip: "Reach for a long one.",
    test: (w) => w.length >= 6,
  },
  {
    id: "double",
    name: "DOUBLE TROUBLE",
    tag: "DOUBLE LETTER",
    desc: "The word must hold a doubled letter — EE, OO, LL, SS…",
    tip: "Look for EE, OO, LL or SS.",
    test: (w) => /([a-z])\1/.test(w),
  },
  {
    id: "ing",
    name: "ING ENDING",
    tag: "ENDS IN -ING",
    desc: "The word must end in -ING.",
    tip: "Sing, spring, evening…",
    test: (w) => w.endsWith("ing"),
  },
  {
    id: "norepeat",
    name: "NO REPEATS",
    tag: "ALL LETTERS DIFFERENT",
    desc: "No letter may appear twice in the word.",
    tip: "Every letter used once.",
    test: (w) => new Set(w).size === w.length,
  },
  {
    id: "hasr",
    name: "R REQUIRED",
    tag: "CONTAINS R",
    desc: "The word must contain the letter R.",
    tip: "Find an R in there.",
    test: (w) => w.includes("r"),
  },
  {
    id: "vowels",
    name: "VOWEL HEAVY",
    tag: "3+ VOWELS",
    desc: "The word needs at least three vowels (A E I O U).",
    tip: "Vowels, vowels, vowels.",
    test: (w) => (w.match(/[aeiou]/g) || []).length >= 3,
  },
  {
    id: "ende",
    name: "E FINISH",
    tag: "ENDS IN E",
    desc: "The word must end in the letter E.",
    tip: "Finish on an E.",
    test: (w) => w.endsWith("e"),
  },
];

export function ruleById(id) {
  return RULE_CARDS.find((r) => r.id === id) || RULE_CARDS[0];
}

// How many words starting with `letter` satisfy this card (cap the count
// early: the game only needs to know there are at least 3).
export function satisfiableCount(rule, letter) {
  const pool = WORDS_BY_LETTER[letter] || [];
  let n = 0;
  for (const w of pool) {
    if (rule.test(w)) {
      n++;
      if (n >= 3) return n;
    }
  }
  return n;
}

// A card is playable from this letter when at least 3 words can satisfy it.
export function isPlayable(rule, letter) {
  return satisfiableCount(rule, letter) >= 3;
}

// The deck for a round: OPEN ROAD first, then the other cards shuffled by seed.
export function buildDeck(rng) {
  const rest = shuffle(
    RULE_CARDS.filter((r) => r.id !== "free"),
    rng,
  );
  return ["free", ...rest.map((r) => r.id)];
}

// The next card after `fromIndex` in the deck that is playable from `letter`;
// falls back to OPEN ROAD when nothing in the deck fits (never deadlocks).
export function nextPlayableCard(deck, fromIndex, letter) {
  for (let i = fromIndex; i < deck.length; i++) {
    const card = ruleById(deck[i]);
    if (isPlayable(card, letter)) return { card, index: i };
  }
  return { card: ruleById("free"), index: fromIndex };
}

// Legal words for a hint: start with `letter`, pass `rule`, not already used.
export function legalWords(letter, rule, usedSet) {
  const pool = WORDS_BY_LETTER[letter] || [];
  return pool.filter((w) => rule.test(w) && !usedSet.has(w));
}
