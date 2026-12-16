# TIDEWRIGHT — The Harbor That Rearranges Itself

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/faris-ecohomes/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/faris-ecohomes/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

**THE TIDE attacks your plan.** Low water exposes the dock row for double
points, high water drowns it beyond clicking and lights the lantern row
instead — so a spot-the-difference hunt is never just "scan left to right":
the water decides which row is worth hunting, the gauge shows its intent,
and the NEXT-FIX strip tells you where to look before the flood takes it.
Wrong clicks break your chain and splash the tide three seconds closer to
its next shift.

## The game

You are the customs inspector of twelve harbors. Each hangs two paintings —
the honest original and a forged copy with lies planted in it. Click every
lie on either painting before the tide rearranges your priorities.

- **12 named harbors** — Dawn Quay to Midnight Customs, each its own hour,
  weather and palette, hiding 5–9 lies.
- **8 kinds of forgery** — vanished, appeared, recolored, resized, flipped,
  shifted, re-patterned, re-counted.
- **4 modes** — Campaign, Blitz 90s, Zen (no tide, no clock), and a Daily
  Harbor that is the same forgery for every inspector that day.
- **36 medals** — bronze, silver and gold for each harbor, kept between visits.
- **CHAIN panel** — consecutive finds multiply your score up to ×5; a splash
  breaks the chain and hurries the tide.
- **Lantern hints** that prefer the lie the tide is about to take.
- Full keyboard play (arrows + Enter), synthesized harbor sound, zero
  network requests: plain static files under `game/`.

## Run it

```sh
node serve.ts        # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in artifact
```

`main.ts` copies the checked-in `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the kit's `buildDossier` — the same
bytes on every run, read-only repository and no network included.

## Layout

- `game/index.html`, `game/style.css` — the inspector's desk
- `game/src/harbors.js` — the twelve harbors and their palettes
- `game/src/props.js` — harbor furniture painters (gulls, cranes, cats…)
- `game/src/scene.js` — seeded scene generation and backdrop painting
- `game/src/forgery.js` — the forger's eight lies
- `game/src/tide.js` — THE TIDE: cycle, intent, splash, band multipliers
- `game/src/sound.js` — synthesized bells, plinks and splashes
- `game/src/main.js` — game state, chain, medals, modes, input
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged

MIT licensed. Original idea, art, names and sounds.
