// The screenshot scenes behind ?shot=title|play|flare|end&seed=N. Each plays the real rules forward
// from a fresh seeded world with the pilot at the controls, so every screenshot is a true frame of
// the game and the same seed always gives the same picture.
import { STEP } from './config.js';
import { pilotControls } from './pilot.js';
import { EVENT_FLARE, EVENT_OVER } from './world.js';

export const SCENE_TITLE = 'title';
export const SCENE_PLAY = 'play';
export const SCENE_OVER = 'over';

function run(world, seconds, reaction, stopWhen) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, pilotControls(world.state, reaction));
    if (stopWhen && stopWhen(world.state, events)) return true;
  }
  return false;
}

/** Stage the named scene in `world`; returns { scene, best } for main.js to draw. */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Mid-game: wave 4 or later, a chain running and a crowd of threats on screen.
    const onScreen = (s) => s.enemies.filter((e) => e.x > 20 && e.x < 1260 && e.y > 100 && e.y < 700).length;
    const kinds = (s) => new Set(s.enemies.map((e) => e.kind)).size;
    run(world, 300, 1, (s) => s.wave >= 6 && s.wave % 5 !== 0 && s.banner === null && !s.shockwave && s.lives >= 2 && onScreen(s) >= 9 && kinds(s) >= 4 && s.chain >= 5 && s.popups.length >= 2);
    return { scene: SCENE_PLAY, best: 18450 };
  }
  if (name === 'flare') {
    // Later: a flare shockwave tearing through a crowded wave.
    let fired = false;
    run(world, 400, 1, (s, events) => {
      if (events & EVENT_FLARE && s.wave >= 5) fired = true;
      return fired && s.shockwave && s.shockwave.radius > 290;
    });
    return { scene: SCENE_PLAY, best: 18450 };
  }
  if (name === 'end') {
    run(world, 900, 0.55, (s, events) => (events & EVENT_OVER) !== 0);
    run(world, 0.8, 0.55, null);
    return { scene: SCENE_OVER, best: Math.max(18450, world.state.score) };
  }
  run(world, 6, 1, null);
  return { scene: SCENE_TITLE, best: 18450 };
}
