# make-lxq-best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Lxq516008/make-lxq-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Lxq516008/make-lxq-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Corewarden** is an original arcade shooter: you run a glowing ring around a reactor core and fire
outward at the threats diving in. One rule, learned in ten seconds: nothing touches the core.

- **Risk pays.** Dashed rings mark the score zones: a kill inside the inner ring pays x3, inside the outer one x2.
  Letting a threat close is a gamble, because a threat that reaches the core costs one of its lives.
- **Chains.** Kills in quick succession build a chain, up to x8, on top of the zone multiplier.
- **Flare.** Kills charge the flare; release it for a shockwave that clears the field.
- **Five threats, one new per wave:** motes drift in, weavers spiral across the ring, splitters break in two,
  lancers stop and fire at you, shells take five hits. Every fifth wave is a swarm. Speeds and counts keep climbing,
  and every fourth wave cleared gives back a core life.
- Score at the top, wave top left, core lives top right, flare meter at the bottom; game over shows the final score,
  wave, kills and best chain, and restarts instantly.

Controls: **A / D** or the **mouse** to run the ring, **Space** or **left click** to fire, **Shift** or **right click**
to flare, **P / Esc** to pause, **M** to mute, **R** to restart.

Everything is plain ES modules on a Canvas 2D, no library, no asset files: shapes are drawn in code and every sound is
synthesised with the Web Audio API, so the game makes no network request.

| File | Job |
| --- | --- |
| `game/src/config.js` | tuning numbers and the palette |
| `game/src/world.js` | the rules: movement, collisions, scoring, lives, waves |
| `game/src/enemies.js` | the five threat kinds and how each moves |
| `game/src/waves.js` | wave plans, formations and escalation |
| `game/src/particles.js` | sparks and floating score text |
| `game/src/render.js` | the playfield drawing |
| `game/src/hud.js` | score, wave, lives, chain, flare meter, wave banner |
| `game/src/screens.js` | title, pause and game-over screens |
| `game/src/input.js` | keyboard and mouse |
| `game/src/audio.js` | synthesised sound effects |
| `game/src/pilot.js` | the autopilot behind the attract mode and the screenshots |
| `game/src/shots.js` | the seeded screenshot scenes (`?shot=flare|play|title|end&seed=7`) |
| `game/src/main.js` | the loop and screen flow |

## Run it

```sh
node serve.ts            # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ and screenshots/, writes dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=a0pz932n&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
