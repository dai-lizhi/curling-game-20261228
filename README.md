# Button & Broom — Midnight Curling Club

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/dai-lizhi/curling-game-20261228/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/dai-lizhi/curling-game-20261228/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete, original curling game for the make.fun bounty
**best-curling-game-20261228-2125** ("Make the best curling game"). Vanilla
JavaScript + canvas, no libraries, no network — every file the page loads
lives under `game/`.

You skip **Ruby** against Captain Frost's **Sapphire** (or a friend, hot-seat)
over **4 ends, 6 stones each**. The sheet is seen from above: hack, hog
lines, guards, and the house with its button. The **end, hammer and score**
are always on screen, with a per-end scoreboard beside the sheet.

## Play it

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network requests are made.

| Control | What it does |
| --- | --- |
| Mouse | Aim — the dotted line shows where the stone will stop |
| A / D or Q / E | Set the turn: the stone curls that way as it slows |
| Hold SPACE (or mouse), release | Charge the weight, then deliver |
| Hold MOUSE or S while it slides | Sweep: the brush trail makes the stone run longer and straighter |
| ↑ / ↓ | Fine aim |
| P / R / M / Esc | Pause / restart match / mute / menu |

Real curling rules, kept honest: only the team closest to the button scores,
one point per counting stone; the team that did not score takes the
**hammer** (last stone) next end and a blank end keeps it; guards are safe
from take-outs until the sixth stone (free guard zone); stones short of the
hog line or through the house come off. Captain Frost reads the house and
calls draws, guards, freezes and take-outs at three difficulties. Sounds —
granite clicks, sliding rumble, brooms, scoring chimes — are synthesized
with WebAudio; there are no audio files.

## Screenshots

Real renders of the game's own code, staged through `?shot=` with seed 7
(see `shots.json`):

| Shot | Scene |
| --- | --- |
| `1-play.jpg` | End 3 — a Ruby stone sliding home, brooms down, brush trail on the ice |
| `2-aim.jpg` | Aiming around the guard: predicted line, weight and turn meters |
| `3-score.jpg` | End scored — counting stone ringed, hammer passing to Sapphire |
| `4-title.jpg` | The Midnight Curling Club menu over the sheet |

## How it is built

```
game/
  index.html        the page (canvas + status line)
  src/config.js     sheet geometry, teams, ice tuning
  src/physics.js    friction, curl, sweeping, collisions, scoring, guards
  src/ai.js         Captain Frost: draw / guard / freeze / take-out calls
  src/render.js     sheet, house, stones, sweepers, brush trail, scoreboard
  src/main.js       match flow, ends and hammer, keyboard + mouse
  src/sounds.js     WebAudio-synthesized granite, rumble and brooms
  src/shots.js      staged screenshot scenes
  src/rng.js        seeded random for reproducible ice
main.ts             hands game/ + screenshots/ to /output with a dossier
vendor/makefun-game.ts   the kit's dossier library, unchanged
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=x88ww8ma&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
