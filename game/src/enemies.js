// The five threats that dive at the core. Each kind has its stats and one behaviour function that
// moves it for a step; world.js owns spawning, collisions and scoring.

export const KINDS = {
  mote: { name: 'MOTE', radius: 11, hp: 1, speed: 72, points: 10, color: '#ffd23f', blurb: 'drifts straight in' },
  weaver: { name: 'WEAVER', radius: 12, hp: 1, speed: 58, points: 20, color: '#3ff7c9', blurb: 'spirals around the ring' },
  splitter: { name: 'SPLITTER', radius: 20, hp: 2, speed: 44, points: 30, color: '#ff6bd5', blurb: 'breaks into two motes' },
  lancer: { name: 'LANCER', radius: 14, hp: 2, speed: 84, points: 40, color: '#b58cff', blurb: 'stops, fires at you, then dives' },
  shell: { name: 'SHELL', radius: 23, hp: 5, speed: 30, points: 60, color: '#ff9f43', blurb: 'armoured: five hits' },
};

/** The order new kinds arrive in, one per wave, with the banner line that introduces each. */
export const UNLOCK_ORDER = ['mote', 'weaver', 'splitter', 'lancer', 'shell'];

const LANCER_HOLD_RADIUS = 360;
const LANCER_AIM_TIME = 1.15;

export function createEnemy(kind, angle, distance, speedScale, center) {
  const spec = KINDS[kind];
  return {
    kind,
    x: center.x + Math.cos(angle) * distance,
    y: center.y + Math.sin(angle) * distance,
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    speed: spec.speed * speedScale,
    spin: 0,
    swirl: kind === 'weaver' ? (angle % 2 > 1 ? 1 : -1) : 0,
    phase: 'dive', // a lancer goes dive -> aim -> dive again
    timer: 0,
    flash: 0,
    alive: true,
  };
}

/** Move one enemy for `dt`. Returns a bolt {x, y, vx, vy} when a lancer fires, else null. */
export function stepEnemy(enemy, dt, center, player, boltSpeed) {
  const dx = center.x - enemy.x;
  const dy = center.y - enemy.y;
  const distance = Math.hypot(dx, dy) || 1;
  const inX = dx / distance;
  const inY = dy / distance;
  enemy.spin += dt * (enemy.kind === 'weaver' ? 4 : 1.4);
  enemy.flash = Math.max(0, enemy.flash - dt);

  if (enemy.kind === 'weaver') {
    // Tangential drift plus a slow fall: a readable spiral that crosses the ring at an angle.
    const tangent = 1.25 * enemy.speed * enemy.swirl;
    enemy.x += (inX * enemy.speed * 0.8 - inY * tangent) * dt;
    enemy.y += (inY * enemy.speed * 0.8 + inX * tangent) * dt;
    return null;
  }

  if (enemy.kind === 'lancer' && enemy.phase !== 'strike') {
    if (enemy.phase === 'dive' && distance <= LANCER_HOLD_RADIUS) {
      enemy.phase = 'aim';
      enemy.timer = LANCER_AIM_TIME;
    }
    if (enemy.phase === 'aim') {
      enemy.timer -= dt;
      if (enemy.timer <= 0) {
        enemy.phase = 'strike';
        enemy.speed *= 1.6;
        const ax = player.x - enemy.x;
        const ay = player.y - enemy.y;
        const len = Math.hypot(ax, ay) || 1;
        return { x: enemy.x, y: enemy.y, vx: (ax / len) * boltSpeed, vy: (ay / len) * boltSpeed };
      }
      return null;
    }
  }

  enemy.x += inX * enemy.speed * dt;
  enemy.y += inY * enemy.speed * dt;
  return null;
}
