// render.js — everything WORDLINK shows on screen.
// The page skeleton lives in index.html; this file owns every dynamic update:
// header numbers, the rule card, the chain board, hints, feedback, the stats
// panels, the bottom data bar, and the how-to / round-over overlays.
import { WORDS } from "./words.js";
import { accuracy, lettersPerMinute, bestChain } from "./chain.js";

function $(id) {
  return document.getElementById(id);
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function hearts(lives, max) {
  let out = "";
  for (let i = 0; i < max; i++) out += i < lives ? "♥" : "♡";
  return out;
}

// The full repaint after any state change.
export function renderAll(game, ui) {
  renderHeader(game);
  renderRuleCard(game);
  renderChainBoard(game);
  renderHints(game, ui);
  renderStats(game);
  renderFeedback(game);
  renderDataBar(game);
  renderKeyboardState(game, ui);
  if (game.status === "over") showGameOver(game);
  else hideGameOver();
}

// ---- header: score, timer, lives, level, streak, and the number ticker ----
function renderHeader(game) {
  $("score-value").textContent = game.score.toLocaleString("en-US");
  $("timer-value").textContent = fmtTime(game.timeLeft);
  const pct = Math.max(0, Math.min(100, (game.timeLeft / game.timeTotal) * 100));
  $("timer-fill").style.width = `${pct}%`;
  $("timer-fill").classList.toggle("low", game.timeLeft <= 15);
  $("lives-value").textContent = hearts(game.lives, 3);
  $("level-value").textContent = `LEVEL ${game.level}`;
  $("streak-value").textContent = `🔥 x${game.streak}`;
  $("best-streak-value").textContent = `BEST ${game.bestStreak}`;
  $("title-line").textContent =
    `WORDLINK — ${game.score.toLocaleString("en-US")} PTS · CHAIN ${game.chain.length} · LEVEL ${game.level}`;
  $("ticker").textContent =
    `CHAIN ${game.chain.length} · LEVEL ${game.level} · STREAK ${game.streak} · BEST CHAIN ${bestChain(game)} · ` +
    `ACCURACY ${accuracy(game)}% · ${lettersPerMinute(game)} LETTERS/MIN · ` +
    `${WORDS.length.toLocaleString("en-US")} WORDS IN BOOK · SEED ${game.seed}`;
}

// ---- rule card: the shifting constraint that changes what is legal ----
function renderRuleCard(game) {
  const card = game.currentRule;
  const el = $("rule-card");
  el.dataset.rule = card.id;
  $("rule-name").textContent = card.name;
  $("rule-tag").textContent = card.tag;
  $("rule-desc").textContent = card.desc;
  $("rule-tip").textContent = `Tip: ${card.tip}`;
  $("rule-count").textContent = `RULE ${game.deckIndex + 1} OF ${game.deck.length} · CHANGES EVERY ${5} WORDS`;
  const intoNext = 5 - (game.chain.length % 5);
  $("progress-fill").style.width = `${((game.chain.length % 5) / 5) * 100}%`;
  $("progress-label").textContent =
    game.chain.length === 0
      ? `First word starts the chain — next rule card in ${intoNext} words`
      : `${intoNext} word${intoNext === 1 ? "" : "s"} to the next rule card`;
}

// ---- chain board: starter + every chained word, with its points ----
function renderChainBoard(game) {
  const list = $("chain-list");
  list.innerHTML = "";
  const starterRow = document.createElement("div");
  starterRow.className = "chain-row starter";
  starterRow.innerHTML =
    `<span class="chain-num">START</span><span class="chain-word">${game.starter.toUpperCase()}</span>` +
    `<span class="chain-pts">—</span>`;
  list.appendChild(starterRow);
  game.chain.forEach((entry, i) => {
    const row = document.createElement("div");
    row.className = "chain-row";
    row.innerHTML =
      `<span class="chain-num">${String(i + 1).padStart(2, "0")}</span>` +
      `<span class="chain-word">${entry.word.toUpperCase()}</span>` +
      `<span class="chain-rule">${entry.ruleId.toUpperCase()}</span>` +
      `<span class="chain-pts">+${entry.points}</span>`;
    list.appendChild(row);
  });
  const next = $("next-letter");
  next.textContent = game.lastLetter.toUpperCase();
  $("next-letter-note").textContent =
    game.status === "over"
      ? "Round over"
      : `Every word must start with ${game.lastLetter.toUpperCase()}`;
}

// ---- hints: three legal words the player may steal ----
function renderHints(game, ui) {
  const box = $("hint-list");
  box.innerHTML = "";
  if (game.hints.length === 0) {
    box.innerHTML = `<span class="hint-empty">No hint — use a wildcard!</span>`;
    return;
  }
  for (const hint of game.hints) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "hint-chip";
    chip.textContent = hint.toUpperCase();
    chip.title = `Play ${hint.toUpperCase()}`;
    chip.addEventListener("click", () => ui.playHint(hint));
    box.appendChild(chip);
  }
}

// ---- right-hand stats panel ----
function renderStats(game) {
  $("stat-words").textContent = String(game.chain.length);
  $("stat-best-chain").textContent = String(bestChain(game));
  $("stat-accuracy").textContent = `${accuracy(game)}%`;
  $("stat-lpm").textContent = String(lettersPerMinute(game));
  $("stat-best-word").textContent = game.bestWord ? game.bestWord.toUpperCase() : "—";
  $("stat-time").textContent = fmtTime(game.timeLeft);
  $("stat-wildcards").textContent = `${game.wildcards} left`;
  $("stat-lives").textContent = `${game.lives} / 3`;
}

// ---- feedback banner under the input: green for good, red for illegal ----
function renderFeedback(game) {
  const el = $("feedback");
  el.textContent = game.feedback.text;
  el.className = `feedback ${game.feedback.kind}`;
}

// ---- bottom data bar: live stats on every screen ----
function renderDataBar(game) {
  $("databar").textContent =
    `WORDS ${game.chain.length} · BEST CHAIN ${bestChain(game)} · ACCURACY ${accuracy(game)}% · ` +
    `${lettersPerMinute(game)} LPM · TIME ${fmtTime(game.timeLeft)} · LEVEL ${game.level} · ` +
    `WILDCARDS ${game.wildcards} · LIVES ${game.lives} · BOOK ${WORDS.length.toLocaleString("en-US")} WORDS · SEED ${game.seed}`;
}

// ---- on-screen keyboard: highlight the required starting letter ----
function renderKeyboardState(game, ui) {
  for (const key of ui.keyButtons) {
    key.classList.toggle("required", key.dataset.letter === game.lastLetter);
  }
}

// ---- overlays ----
export function showHowTo() {
  $("howto-overlay").classList.add("open");
}
export function hideHowTo() {
  $("howto-overlay").classList.remove("open");
}
export function howToOpen() {
  return $("howto-overlay").classList.contains("open");
}

function bestScore() {
  try {
    return Number(window.localStorage.getItem("wordlink-best") || "0");
  } catch {
    return 0;
  }
}
function saveBestScore(score) {
  try {
    if (score > bestScore()) window.localStorage.setItem("wordlink-best", String(score));
  } catch {
    // Private mode or no storage: the round still counts.
  }
}

function showGameOver(game) {
  const prevBest = bestScore();
  const isNewBest = game.score > prevBest && game.score > 0;
  saveBestScore(game.score);
  $("over-reason").textContent = game.overReason;
  $("over-score").textContent = game.score.toLocaleString("en-US");
  $("over-words").textContent = String(game.chain.length);
  $("over-best-chain").textContent = String(bestChain(game));
  $("over-best-word").textContent =
    game.bestWord ? `${game.bestWord.toUpperCase()} +${game.bestWordPoints}` : "—";
  $("over-accuracy").textContent = `${accuracy(game)}%`;
  $("over-lpm").textContent = String(lettersPerMinute(game));
  $("over-best").textContent = isNewBest
    ? `★ NEW BEST SCORE! (previous best ${prevBest.toLocaleString("en-US")})`
    : `Best score: ${bestScore().toLocaleString("en-US")}`;
  $("gameover-overlay").classList.add("open");
}
function hideGameOver() {
  $("gameover-overlay").classList.remove("open");
}
