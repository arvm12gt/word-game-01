// input.js — keyboard, mouse and buttons for WORDLINK.
// Type a word and press Enter (or click PLAY); click the on-screen letters;
// click a hint chip to play it; W spends a wildcard, N starts a new game,
// ? opens the how-to panel. All input funnels through one submit() so the
// feedback and the score always agree.
import { submitWord } from "./chain.js";
import { renderAll, showHowTo, hideHowTo, howToOpen } from "./render.js";

const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

export function buildKeyboard(ui) {
  const board = document.getElementById("keyboard");
  board.innerHTML = "";
  ui.keyButtons = [];
  for (const row of KEY_ROWS) {
    const rowEl = document.createElement("div");
    rowEl.className = "key-row";
    for (const letter of row) {
      const key = document.createElement("button");
      key.type = "button";
      key.className = "key";
      key.dataset.letter = letter;
      key.textContent = letter.toUpperCase();
      key.addEventListener("click", () => {
        if (ui.game.status === "playing") appendLetter(ui, letter);
      });
      rowEl.appendChild(key);
      ui.keyButtons.push(key);
    }
    if (row === "zxcvbnm") {
      const back = document.createElement("button");
      back.type = "button";
      back.className = "key wide";
      back.textContent = "⌫";
      back.title = "Backspace";
      back.addEventListener("click", () => backspaceLetter(ui));
      rowEl.appendChild(back);
      const enter = document.createElement("button");
      enter.type = "button";
      enter.className = "key wide enter";
      enter.textContent = "ENTER";
      enter.title = "Play the word";
      enter.addEventListener("click", () => submitCurrent(ui, false));
      rowEl.appendChild(enter);
    }
    board.appendChild(rowEl);
  }
}

function inputEl() {
  return document.getElementById("word-input");
}

function appendLetter(ui, letter) {
  const input = inputEl();
  if (input.value.length < 12) input.value += letter;
  input.focus();
}

function backspaceLetter(ui) {
  const input = inputEl();
  input.value = input.value.slice(0, -1);
  input.focus();
}

// Play the word in the input box. When `wildcard` is true the start-letter
// rule is waived (the word must still be real and fit the rule card).
export function submitCurrent(ui, wildcard) {
  const input = inputEl();
  const word = input.value.trim().toLowerCase();
  const result = submitWord(ui.game, word, { wildcard });
  input.value = "";
  renderAll(ui.game, ui);
  input.focus();
  return result;
}

export function bindInput(ui) {
  const input = inputEl();
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submitCurrent(ui, false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (howToOpen()) {
      if (event.key === "Escape" || event.key === "?") hideHowTo();
      return;
    }
    if (event.target === input) return;
    if (event.key === "Enter") {
      submitCurrent(ui, false);
    } else if (event.key === "Backspace") {
      backspaceLetter(ui);
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      appendLetter(ui, event.key.toLowerCase());
    } else if (event.key === "?") {
      showHowTo();
    }
  });

  document.getElementById("play-button").addEventListener("click", () => submitCurrent(ui, false));
  document.getElementById("wildcard-button").addEventListener("click", () => {
    const inputBox = inputEl();
    if (inputBox.value.trim() === "") {
      ui.game.feedback = {
        kind: "info",
        text: "Wildcard ready — type a word first, then press WILDCARD to play it from any letter.",
      };
      renderAll(ui.game, ui);
      return;
    }
    submitCurrent(ui, true);
  });
  document.getElementById("new-game-button").addEventListener("click", () => ui.newGame());
  document.getElementById("howto-button").addEventListener("click", showHowTo);
  document.getElementById("howto-close").addEventListener("click", hideHowTo);
  document.getElementById("howto-play").addEventListener("click", hideHowTo);
  document.getElementById("howto-overlay").addEventListener("click", (event) => {
    if (event.target.id === "howto-overlay") hideHowTo();
  });
  document.getElementById("again-button").addEventListener("click", () => ui.newGame());
  document.getElementById("gameover-overlay").addEventListener("click", (event) => {
    if (event.target.id === "gameover-overlay") ui.newGame();
  });
}
