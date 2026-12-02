# WORDLINK — the word-chain race

[![WORDLINK](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arvm12gt/word-game-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arvm12gt/word-game-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**WORDLINK** is a word-chain race: every word you play must start with the last
letter of the previous word — under a rule card that changes what is legal
every few moves. There is no hidden word to guess. The chain *is* the game.

## The twist

Wordle hides one target word and grades your guesses against it. WORDLINK hides
nothing: every move is yours to invent, and the puzzle is the chain itself —
what can you play next that is legal, long, and keeps the chain alive under a
rule that just changed?

- **Chain words.** Each word must start with the last letter of the previous
  word: `TURTLE → EAGLE → ENGINE → EAGER → RABBIT…`
- **Real words only.** Every word must be in the game's own 2,987-word book.
  Made-up words cost a life.
- **Rule cards.** A new card lands every 5 words and changes what counts:
  double letters, `-ING` endings, 6+ letters, no repeated letters, 3+ vowels,
  must contain R, must end in E — and a card is only dealt when words exist
  that can satisfy it from the current letter, so a round can never deadlock.
- **Beat the clock.** 90 seconds, 3 lives, 2 wildcards. Long words buy extra
  seconds; levelling up buys 5. Three bad words end the round.

## Scoring

10 points per letter, +5 per word already chained, and a streak multiplier up
to ×2. Hints show three legal words for the current letter + rule — click one
to play it. A wildcard plays any word from any letter (2 per round).

## Controls

Type a word + **Enter** to play · Click letters on the on-screen keyboard ·
Click a **hint chip** to play it · **★ WILDCARD** plays any word from any
letter · **↻ NEW GAME** restarts · **?** opens the how-to panel.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome
— keyboard + mouse, no install, no network. `?seed=N` replays the same
opening; `?shot=cover|howto|end&seed=1` renders the deterministic screenshot
states (mid-game, how-to panel, round over).

## Files

- `game/index.html` — the page skeleton
- `game/src/words.js` — the 2,987-word book, written out by hand
- `game/src/rules.js` — the rule cards + satisfiability checks
- `game/src/chain.js` — game state, validation, scoring, the clock
- `game/src/prng.js` — seeded randomness (mulberry32)
- `game/src/render.js` — everything on screen
- `game/src/input.js` — keyboard, mouse, buttons
- `game/src/shots.js` — deterministic `?shot=` states
- `game/src/main.js` — boot
- `game/src/style.css` — the board
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes
  `dossier.json` via the vendored make.fun library)
