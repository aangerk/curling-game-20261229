# Granite & Gold — Curling Club

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/aangerk/curling-game-20261229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/aangerk/curling-game-20261229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

Entry for the make.fun bounty: https://make.fun/bounty/best-curling-game-20261228-2125
Repository: `curling-game-20261229`

A complete curling match against the Amber skip, played from above on a
pebbled club sheet: hack on the left, house on the right, the scoreboard
always showing the end, the hammer, stones left and shot rock.

## How it plays

- **Call the shot.** Mouse aims the delivery line (a dotted preview shows
  the curl), the wheel or W/S sets the weight on a meter marked GUARD /
  DRAW / HIT & ROLL / TAKE-OUT, and Q/E picks the handle — in-turn curls
  down the sheet, out-turn curls up. Click or SPACE delivers.
- **Sweep it home.** Hold the mouse or SPACE while your stone slides: the
  two sweepers scrub ahead of it, the brush trail polishes bright, drag
  drops and the curl straightens — exactly what sweeping buys you, until
  your sweep energy runs down.
- **Real ends.** 8 stones a side, alternating, hammer to the team that did
  not score (a blank end keeps the hammer), hog-line and back-line rules,
  only the closest stone's team counts, extra end if the match is tied.
  Choose 4 or 8 ends and three difficulties on the title screen.
- **A skip that reads ice.** The Amber AI searches hundreds of candidate
  deliveries through the same physics — draws, guards, hit-and-rolls and
  take-outs at both handles — and plays the house it likes best, with
  execution error scaled by difficulty. Its sweepers rescue stones that
  would die before the hog line.
- **Physics with the late break.** Ice friction, curl that bites harder as
  the stone slows, elastic stone-on-stone collisions with a little energy
  loss, and stones that come to rest where the numbers say.

Synthesised rink audio (granite rumble, clacks, brush swishes) with no
audio files; M mutes, F fast-forwards a sliding stone, R restarts.

## Layout

`game/` is plain static files with no build step and no network request:
`game/index.html` plus ES modules split by job — `config.js` (sheet and
teams), `physics.js` (friction, curl, collisions, scoring), `ai.js` (the
Amber skip's shot search), `render.js` (sheet, stones, sweepers, brush
trail, scoreboard), `audio.js`, `shots.js` (seeded showcase scenes) and
`main.js` (match flow and input). `main.ts` hands the game in: it copies
`game/` and `screenshots/` to `/output` and writes `dossier.json` with
`vendor/makefun-game.ts`. Serve locally with `node serve.ts`.
