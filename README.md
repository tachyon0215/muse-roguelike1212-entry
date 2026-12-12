[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/tachyon0215/muse-roguelike1212-entry/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/tachyon0215/muse-roguelike1212-entry/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# EMBERDECK — Ashes of the Hollow Spire

An original roguelike deckbuilder that runs offline in a desktop browser
from static files. Climb the Hollow Spire room by room along a branching
map: fight enemies whose next move is always telegraphed as an intent,
spend 3 energy a turn on a hand of cards drawn from your deck, take card
rewards after battles, rest or forge at shrines, buy and remove cards at
the coal shop, gamble on random events, collect relics, and defeat the
Lord of the Hollow Spire to end the run in victory.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Mouse: click a card to select it, click an enemy to play it on them;
click rooms on the map to travel. Keyboard: 1–5 select a card, E or Enter
ends the turn (or plays a selected card on the first enemy).

## Layout

- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html` — the page; `game/src/` holds the game, one job per
  file: `random.js` (seeded RNG), `cards.js` (24 cards), `enemies.js`
  (foes and intents), `mapgen.js` (branching room map), `run.js` (run and
  combat rules), `render.js` (canvas drawing), `audio.js` (synth sounds),
  `input.js` (mouse and keys), `shots.js` (deterministic screenshot
  scenes), `main.js` (boot and wiring).
- `screenshots/` — four real renders: title, map, combat, reward.
- `shots.json` — the seed and query for each screenshot scene
  (`?shot=title|map|combat|reward&seed=N`).

## Verify the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
