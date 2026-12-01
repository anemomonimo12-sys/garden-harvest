# Sunnypatch Garden

A complete, original 2D gardening game that runs offline in a desktop browser
from plain static files. Plant seeds in 12 beds, water them with the can,
watch five original crops grow at their own pace, and harvest them for coins
before the 14-day spring season ends.

The twist: every crop pays off on a different schedule — quick Sunspuds or
slow Moonmelons — and Day 14 is the Moonmelon Festival, when Moonmelons sell
double. Water carries in the can between days, soil fertility drains as you
plant and is restored with compost, and rain waters every bed for free.

## Play

- Serve `game/` with any static server (`node serve.ts`, then open
  http://localhost:8080), or just open `game/index.html`.
- Mouse: click a bed with the tool in hand. Keys: `1–4` tools (trowel, watering
  can, harvest basket, compost), arrows move the bed cursor, `Enter` acts,
  `E` ends the day, `R` refills the can at the pond, `M` sound, `H` help.

## Layout

- `game/index.html` + `game/styles.css` — the page.
- `game/src/crops.js` — the five crops: schedules, prices, payoffs.
- `game/src/garden.js` — state and rules: plots, soil, water, shop, days.
- `game/src/render.js` — all canvas drawing, including the calendar and HUD.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — synthesised sounds and music (Web Audio, no files).
- `game/src/shots.js` — the `?shot=` scenes behind the screenshots.
- `game/src/main.js` — boot and redraw loop.
- `game/src/rng.js` — the seeded random generator.
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the
  dossier). `vendor/makefun-game.ts` is the kit's copy, unchanged.

## Screenshots

Four real renders of the game's own code, staged through `?shot=`:
`1-cover.jpg` (busy mid-season garden), `2-planting.jpg` (Day 1),
`3-harvest.jpg` (Day 7, ripe crops), `4-festival.jpg` (Day 14 festival).

MIT licensed. Built for the make.fun "best gardening game" bounty.
