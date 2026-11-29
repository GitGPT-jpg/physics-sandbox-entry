[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/GitGPT-jpg/physics-sandbox-entry/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/GitGPT-jpg/physics-sandbox-entry/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

# Tumbleworks — Gravity Yard

A complete, original 2D physics sandbox game that plays offline in a desktop browser from its own files. Built for the [make.fun best physics sandbox game bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/index.html` and its ES modules under `game/src/` are all there is.

## The game

Build it. Break it. Build it better. A verlet physics yard with balls, crates, planks, wheels, springs, ropes, pins and a blast tool:

- **10 tools** (keys 1–0): grab and drag parts, drop balls, crates, planks and wheels, aim planks/springs/ropes by dragging, nail parts in place, explode things, erase them.
- **Real stacking**: boxes and planks collide edge-to-edge with friction, so towers stand, sag under load (planks blush red as their joints strain) and snap when overloaded.
- **Three goals**: bridge the chasm and get a ball to rest on the far cliff, stack any part above the flag line, and topple the tower's crown.
- **Presets**: a pyramid tower, a plank bridge over the chasm, a plank car that jumps the chasm off a crate ramp, and a crane with a wrecking ball on a rope.
- **Gravity slider, pause, clear, fresh yard**, synthesized WebAudio thuds and pops, dust and blast flashes.

## How it is built

- `game/src/engine.js` — verlet particles, rod/spring/rope constraints, terrain, particle and edge collision, blasts.
- `game/src/world.js` — spawning bodies (balls, boxes, planks, wheels, springs, ropes) and the three goals.
- `game/src/presets.js` — the tower, bridge, jump car and wrecking-ball crane.
- `game/src/render.js` — sky, terrain, textured bodies, strain tinting, dust, ghost previews.
- `game/src/input.js` — mouse and keyboard, grab spring, drag-to-aim placement.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|build|collapse|flight&seed=7`).
- `game/src/audio.js` — synthesized sound, no audio files.
- `game/src/config.js`, `game/src/random.js` — shared constants and a seeded generator.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.

## Screenshots

Real renders of the game's own code, taken in headless Chrome (see `shots.json` for the scene each one runs):

1. `1-start.jpg` — the yard as a player finds it: tower, crane and wrecker.
2. `2-build.jpg` — a ball rolling across the plank bridge over the chasm.
3. `3-collapse.jpg` — the wrecking ball mid-swing, the tower's crown knocked off.
4. `4-flight.jpg` — the plank car airborne over the chasm.

## License

MIT — see `LICENSE`.
