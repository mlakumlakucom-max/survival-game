# Emberfall Isle — a survival game

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/mlakumlakucom-max/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/mlakumlakucom-max/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Isle** is a complete top-down survival game that runs offline in a
desktop browser from static files. You are Wren, a castaway on a small island.
Gather by day, survive the shade wisps by night, and see how many days you last.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No build step, no network requests, no assets to download — all art
is drawn on canvas and all sounds are synthesized live with WebAudio.

| Control | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse | Aim |
| Click (hold) | Swing axe / spear — chop trees, mine rocks, fight wisps |
| E | Pick berries from a bush |
| Q | Eat a berry (+hunger) |
| 1 | Craft campfire — 5 wood, 3 stone (wisps burn in its light) |
| 2 | Craft torch — 2 wood (carry light at night) |
| 3 | Craft spear — 3 wood, 2 stone (longer reach, harder hits) |
| 4 | Craft bandage — 2 berries (heal 40 health) |
| P | Pause · M | Mute |

## The survival loop

- **Day (60 s):** chop trees for wood, mine rocks for stone, pick berries.
  The island regrows what you take, so it never runs dry.
- **Night (40 s):** a wave of shade wisps rises from the dark — more of them,
  and tougher, every night. Fire is your friend: campfire light burns them,
  a torch lets you see them coming.
- **Health & hunger:** hunger drains over time and faster at night; starving
  drains health. Eat berries, craft bandages, stay fed.
- **Lives:** three hearts. Fall and you wake by your campfire with half a
  belly. Lose the third and the isle keeps you — the game-over screen shows
  your final score, days survived, wisps banished, and campfires built.
- **Score:** gathering, crafting, banishing wisps, clearing waves, and every
  dawn you live to see.

Weather rolls in too — rain showers, drifting clouds, fireflies at night —
and a day-night dial in the HUD shows how much light you have left.

## Layout

- `game/index.html` — the page; `game/src/` — one file per job:
  `config.js` (tuning), `world.js` (island, day/night, weather),
  `player.js` (Wren), `enemies.js` (wisp waves), `crafting.js` (inventory
  and recipes), `render.js` (canvas art and HUD), `input.js`, `audio.js`
  (synthesized sounds), `shots.js` (`?shot=day|night|craft|over` scenes),
  `main.js` (the game loop).
- `screenshots/` — real renders of the game's own code.
- `main.ts` — the make.fun hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Screenshots

The cover shows a morning of gathering; the rest show the first night's wave
around a campfire, a campfire crafted at dusk with a full pouch, and the
game-over screen with the final score.

Play it, survive it — and if you like building things like this, try
[make.fun](https://make.fun/r/zsb51cn8).
