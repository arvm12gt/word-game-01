// chain.js — WORDLINK game state, validation and scoring.
// One round: 90 seconds, 3 lives, 2 wildcards. Every accepted word must start
// with the last letter of the previous word, be a real word in the book, and
// satisfy the current rule card. Levels rise every 5 chained words.
import { WORDS, WORD_SET, WORDS_BY_LETTER, STARTERS } from "./words.js";
import {
  ruleById,
  buildDeck,
  nextPlayableCard,
  legalWords,
} from "./rules.js";
import { mulberry32, pickOne } from "./prng.js";

export const ROUND_SECONDS = 90;
export const START_LIVES = 3;
export const START_WILDCARDS = 2;
export const WORDS_PER_LEVEL = 5;

// Points for a word: 10 per letter, +5 per word already in the chain, times a
// streak multiplier that grows 10% per streak step up to x2.
export function scoreWord(word, chainLength, streak) {
  const base = word.length * 10 + chainLength * 5;
  const mult = 1 + Math.min(streak, 10) * 0.1;
  return Math.round(base * mult);
}

// Extra seconds a long word buys: 8+ letters earn 4s, 6-7 letters earn 2s.
export function timeBonusSeconds(word) {
  if (word.length >= 8) return 4;
  if (word.length >= 6) return 2;
  return 0;
}

// A fresh round for `seed`. The starter word and the rule-card deck both come
// from the seed, so ?seed=N replays the same opening every time.
export function createGame(seed) {
  const rng = mulberry32(seed);
  const starter = pickOne(STARTERS, rng);
  const deck = buildDeck(rng);
  const game = {
    seed,
    rng,
    deck,
    deckIndex: 0,
    currentRule: ruleById(deck[0]),
    chain: [],
    used: new Set(),
    score: 0,
    streak: 0,
    bestStreak: 0,
    level: 1,
    lives: START_LIVES,
    wildcards: START_WILDCARDS,
    timeLeft: ROUND_SECONDS,
    timeTotal: ROUND_SECONDS,
    elapsed: 0,
    lettersPlayed: 0,
    correct: 0,
    wrong: 0,
    status: "playing", // 'playing' | 'over'
    overReason: "",
    feedback: {
      kind: "info",
      text: `Round started — chain from “${starter.toUpperCase()}”. Your first word must start with ${starter[starter.length - 1].toUpperCase()}.`,
    },
    hints: [],
    lastLetter: starter[starter.length - 1],
    starter,
    bestWord: "",
    bestWordPoints: 0,
    frozen: false, // screenshot states freeze the clock
  };
  refreshHints(game);
  return game;
}

// Three hint words for the current letter + rule, sampled from the seed rng.
export function refreshHints(game) {
  const legal = legalWords(game.lastLetter, game.currentRule, game.used);
  const hints = [];
  if (legal.length > 0) {
    const step = Math.max(1, Math.floor(legal.length / 3));
    let at = Math.floor(game.rng() * Math.min(step, legal.length));
    for (let i = 0; i < 3 && legal.length > 0; i++) {
      hints.push(legal[at % legal.length]);
      at += step;
    }
  }
  game.hints = [...new Set(hints)].slice(0, 3);
  return game.hints;
}

// Letters per minute, the speed stat on the bottom bar.
export function lettersPerMinute(game) {
  // A 10-second warm-up floor keeps the stat sane in the opening seconds.
  const minutes = Math.max(game.elapsed, 10) / 60;
  return Math.round(game.lettersPlayed / minutes);
}

// Accuracy over all submitted words this round.
export function accuracy(game) {
  const total = game.correct + game.wrong;
  if (total === 0) return 100;
  return Math.round((game.correct / total) * 100);
}

// The longest chain this round (the chain never shrinks, so it is its length).
export function bestChain(game) {
  return game.chain.length;
}

// Why a word is illegal: the exact reason shown in red feedback.
function rejectionReason(game, word) {
  if (word.length === 0) return "Type a word first.";
  if (!WORD_SET.has(word)) return `“${word.toUpperCase()}” is not in the wordbook.`;
  if (game.used.has(word)) return `“${word.toUpperCase()}” is already in the chain.`;
  if (word.length < 3) return "Words need at least 3 letters.";
  if (word[0] !== game.lastLetter) {
    return `Must start with ${game.lastLetter.toUpperCase()} — the last letter of “${game.chain[game.chain.length - 1].toUpperCase()}”.`;
  }
  if (!game.currentRule.test(word)) {
    return `Rule card ${game.currentRule.name}: ${game.currentRule.desc}`;
  }
  return "";
}

// Play one word. Returns { ok, points, reason, leveledUp } and mutates the game.
export function submitWord(game, rawWord, opts) {
  const useWildcard = !!(opts && opts.wildcard);
  const word = String(rawWord || "").trim().toLowerCase();
  if (game.status !== "playing") {
    return { ok: false, points: 0, reason: "The round is over — start a new game.", leveledUp: false };
  }
  if (useWildcard && game.wildcards <= 0) {
    return { ok: false, points: 0, reason: "No wildcards left.", leveledUp: false };
  }
  // The wildcard waives the start-letter check only; the word must still be
  // real and still satisfy the rule card.
  let reason = "";
  if (word.length === 0) reason = "Type a word first.";
  else if (!WORD_SET.has(word)) reason = `“${word.toUpperCase()}” is not in the wordbook.`;
  else if (game.used.has(word)) reason = `“${word.toUpperCase()}” is already in the chain.`;
  else if (word.length < 3) reason = "Words need at least 3 letters.";
  else if (!useWildcard && word[0] !== game.lastLetter) {
    reason = `Must start with ${game.lastLetter.toUpperCase()} — the last letter of “${game.starter.toUpperCase()}” or the last chained word.`;
    if (game.chain.length > 0) {
      reason = `Must start with ${game.lastLetter.toUpperCase()} — the last letter of “${game.chain[game.chain.length - 1].word.toUpperCase()}”.`;
    }
  } else if (!game.currentRule.test(word)) {
    reason = `Rule card ${game.currentRule.name}: ${game.currentRule.desc}`;
  }
  if (reason) {
    game.wrong++;
    game.streak = 0;
    game.lives--;
    game.feedback = { kind: "bad", text: `✗ ${reason}` };
    if (game.lives <= 0) endRound(game, "Out of lives — the chain broke three times.");
    return { ok: false, points: 0, reason, leveledUp: false };
  }

  const points = scoreWord(word, game.chain.length, game.streak);
  game.chain.push({ word, points, ruleId: game.currentRule.id });
  game.used.add(word);
  game.score += points;
  game.streak++;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.correct++;
  game.lettersPlayed += word.length;
  if (points > game.bestWordPoints) {
    game.bestWordPoints = points;
    game.bestWord = word;
  }
  if (useWildcard) game.wildcards--;
  const bonus = timeBonusSeconds(word);
  if (bonus > 0) game.timeLeft += bonus;
  game.lastLetter = word[word.length - 1];
  game.feedback = {
    kind: "good",
    text: `✓ ${word.toUpperCase()} +${points} — chain x${game.streak}${bonus > 0 ? ` · +${bonus}s time bonus` : ""}${useWildcard ? " · wildcard used" : ""}`,
  };

  let leveledUp = false;
  if (game.chain.length % WORDS_PER_LEVEL === 0) {
    game.level++;
    game.timeLeft += 5;
    const next = nextPlayableCard(game.deck, game.deckIndex + 1, game.lastLetter);
    game.deckIndex = next.index;
    game.currentRule = next.card;
    leveledUp = true;
    game.feedback = {
      kind: "good",
      text: `★ LEVEL ${game.level} — new rule card: ${game.currentRule.name}! +5s · ${word.toUpperCase()} +${points}`,
    };
  }
  refreshHints(game);
  return { ok: true, points, reason: "", leveledUp };
}

// One clock tick (1 second) while the round is live.
export function tick(game) {
  if (game.status !== "playing" || game.frozen) return;
  game.timeLeft--;
  game.elapsed++;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endRound(game, "Time up — the 90-second round is over.");
  }
}

// End the round with a reason; the overlay shows the final numbers.
export function endRound(game, reason) {
  game.status = "over";
  game.overReason = reason;
}

// How many words in the book start with each letter — shown on the data bar.
export function bookSizeByLetter() {
  const counts = {};
  for (const w of WORDS) counts[w[0]] = (counts[w[0]] || 0) + 1;
  return counts;
}
export { WORDS_BY_LETTER, WORDS };
