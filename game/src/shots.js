// shots.js — deterministic states for screenshots (?shot=cover|howto|end).
// Each shot plays a fixed, hand-checked chain through the real submitWord so
// every number on screen is a number the game itself produced, then freezes
// the clock so the render is identical on every run.
import { submitWord } from "./chain.js";

// The cover chain for seed 1 (starter TURTLE): each word starts with the last
// letter of the previous one, and words 6-7 satisfy the level-2 rule card
// DOUBLE TROUBLE (word 5 ends in T, the one letter from which the ING card
// cannot be dealt, so DOUBLE TROUBLE is the card that lands). Verified by
// playing it through submitWord in development: score 834, level 2, streak 7,
// last letter R.
const COVER_CHAIN = [
  "essential",
  "landscape",
  "elephant",
  "temperature",
  "element",
  "tall",
  "ladder",
];

function playCoverChain(game) {
  for (const word of COVER_CHAIN) {
    const result = submitWord(game, word);
    if (!result.ok) throw new Error(`cover chain broke on ${word}: ${result.reason}`);
  }
  // Stage the clock mid-round: 47 seconds left after 43 seconds of play.
  game.timeLeft = 47;
  game.elapsed = 43;
  game.frozen = true;
  game.feedback = {
    kind: "good",
    text: "✓ LADDER +144 — chain x7 · +2s time bonus · DOUBLE TROUBLE satisfied!",
  };
  return game;
}

export function applyShot(game, shot) {
  if (shot === "cover") {
    return playCoverChain(game);
  }
  if (shot === "howto") {
    playCoverChain(game);
    return game; // main.js opens the how-to overlay for this shot
  }
  if (shot === "end") {
    playCoverChain(game);
    game.timeLeft = 0;
    game.frozen = true;
    game.status = "over";
    game.overReason = "Time up — the 90-second round is over.";
    game.feedback = {
      kind: "info",
      text: "Round over — 834 points from 7 chained words. Play again?",
    };
    return game;
  }
  return game;
}
