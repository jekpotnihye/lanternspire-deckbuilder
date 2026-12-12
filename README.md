# Lanternspire

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jekpotnihye/lanternspire-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jekpotnihye/lanternspire-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

An original roguelike deckbuilder game. Play Lira the Lantern Keeper: climb the
Ember Spire through a branching map of rooms, fight enemies whose intents are
shown before they act, build your deck from reward cards, rest at shrines, spend
gold at the Ember Market, and defeat the Spire Warden at the summit to win the run.

## How to play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080 in a desktop browser. No network requests, no libraries.

- Mouse: click cards, enemies, and map rooms. Click a card, then click an enemy.
- Keyboard: `1-7` play cards, `E` end turn, `D` view deck, `M` mute, `F` fullscreen,
  `Enter` start, `R` new run after a run ends, `Esc` close panels.
- Each turn you get 3 Energy. Block resets at the start of your turn. Read the
  enemy intent bubbles (attack / block / buff / sap) before you spend your energy.
- After each fight, pick a reward card. Elite fights grant a relic. The boss room
  ends the run: win it and the spire is lit; fall and the lantern goes out.

## Layout

- `main.ts` — Node 22 program that hands the entry in (copies `game/` and
  `screenshots/`, writes `dossier.json` via `buildDossier`).
- `game/index.html` — the page; one canvas.
- `game/src/main.js` — boot, input, game loop, test hooks.
- `game/src/render.js` — all drawing and click hit-testing.
- `game/src/combat.js` — turn-based combat, intents, rewards.
- `game/src/cards.js` — the original card set.
- `game/src/enemies.js` — enemy kinds and intent rolling.
- `game/src/runmap.js` — the branching map of rooms.
- `game/src/random.js` — seeded random numbers.
- `game/src/audio.js` — synthesized WebAudio sound, no audio files.
- `game/src/shots.js` — deterministic screenshot presets.
- `vendor/makefun-game.ts` — copied unchanged from the competition kit.
- `screenshots/` — real renders of this game's own code.

## Development

Built for the make.fun competition
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
Original names, art, and sounds; no commercial game is copied.
