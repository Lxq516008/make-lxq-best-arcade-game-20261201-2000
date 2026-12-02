// A simple pilot that plays the real rules: it turns toward the threat nearest the core and keeps
// firing. The title screen's attract mode and the screenshot scenes use it, so what they show is
// the game actually being played. `reaction` slows its turning to make it beatable.
import { CENTER } from './config.js';

export function pilotControls(state, reaction = 1) {
  let target = null;
  let nearest = Infinity;
  for (const enemy of state.enemies) {
    const d = Math.hypot(enemy.x - CENTER.x, enemy.y - CENTER.y);
    if (d < nearest && d < 700) {
      nearest = d;
      target = Math.atan2(enemy.y - CENTER.y, enemy.x - CENTER.x);
    }
  }
  let steer = 0;
  if (target !== null && reaction < 1) {
    // A slow pilot: only turns on some frames, so it falls behind when the waves speed up.
    const beat = Math.floor(state.time * 20) % 10;
    if (beat >= reaction * 10) return { steer: 0, target: null, fire: true, flare: false };
  }
  return {
    steer,
    target,
    fire: target !== null,
    flare: state.flare >= 1 && state.enemies.length >= 6,
  };
}
