// main.js — WORDLINK boot.
// Reads ?seed=N and ?shot=cover|howto|end from the URL, builds a round, paints
// it, wires the input, and ticks the clock once a second while the round is
// live. Screenshot states freeze the clock so every render is identical.
import { createGame, tick } from "./chain.js";
import { seedFromUrl } from "./prng.js";
import { renderAll, showHowTo } from "./render.js";
import { buildKeyboard, bindInput } from "./input.js";
import { applyShot } from "./shots.js";

const params = new URLSearchParams(window.location.search);
const seed = seedFromUrl(window.location.search);
const shot = params.get("shot") || "";

const ui = {
  game: null,
  keyButtons: [],
  // Play a hint word straight from its chip.
  playHint(word) {
    const input = document.getElementById("word-input");
    input.value = word;
    document.getElementById("play-button").click();
  },
  // Start a fresh round with a new clock seed and repaint everything.
  newGame() {
    const freshSeed = (Date.now() % 2147483647) >>> 0;
    ui.game = createGame(freshSeed);
    document.getElementById("word-input").value = "";
    renderAll(ui.game, ui);
    document.getElementById("word-input").focus();
  },
};

ui.game = createGame(seed);
if (shot === "cover" || shot === "howto" || shot === "end") {
  applyShot(ui.game, shot);
}

buildKeyboard(ui);
bindInput(ui);
renderAll(ui.game, ui);
if (shot === "howto") showHowTo();

document.getElementById("word-input").focus();

// The round clock: one tick a second, only while the round is live and the
// clock is not frozen for a screenshot state.
window.setInterval(() => {
  if (ui.game.status === "playing" && !ui.game.frozen) {
    tick(ui.game);
    renderAll(ui.game, ui);
  }
}, 1000);
