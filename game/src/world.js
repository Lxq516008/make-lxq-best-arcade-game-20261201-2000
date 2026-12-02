// The rules of Corewarden: the warden runs a ring around a reactor core and fires outward at the
// threats diving in. A kill close to the core pays up to x3, quick kills build a chain multiplier,
// and kills charge the flare, a shockwave that clears the field. A threat that reaches the core,
// touches the warden or a lancer bolt that hits it costs one of the core's lives.
import { BOLT, BULLET, CENTER, CHAIN, CORE, FIELD, FLARE, LIVES, PALETTE, PLAYER, WAVE, ZONES } from './config.js';
import { createEnemy, KINDS, stepEnemy } from './enemies.js';
import { burst, popup, stepParticles, stepPopups } from './particles.js';
import { createRng } from './rng.js';
import { planWave, speedScaleForWave, waveTitle } from './waves.js';

export const EVENT_SHOT = 1;
export const EVENT_KILL = 2;
export const EVENT_HURT = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;
export const EVENT_FLARE = 32;
export const EVENT_BONUS = 64;

const SPAWN_DISTANCE = 760;
const TAU = Math.PI * 2;

export function wrapAngle(a) {
  a %= TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

/** The score multiplier for a kill at `distance` from the core. */
export function zoneMultiplier(distance) {
  for (const zone of ZONES) if (distance <= zone.inside) return zone.multiplier;
  return 1;
}

export function chainMultiplier(chain) {
  return Math.min(CHAIN.maxMultiplier, 1 + Math.floor(chain / CHAIN.perStep));
}

export function createWorld(seed) {
  const world = { seed, state: null };
  world.reset = (nextSeed = world.seed) => {
    world.seed = nextSeed;
    world.state = freshState(nextSeed);
  };
  world.step = (dt, controls) => stepWorld(world.state, dt, controls);
  world.reset(seed);
  return world;
}

function freshState(seed) {
  const state = {
    rng: createRng(seed),
    time: 0,
    score: 0,
    kills: 0,
    lives: LIVES.start,
    wave: 0,
    plan: [],
    spawnClock: 0,
    banner: null,
    enemies: [],
    bullets: [],
    bolts: [],
    particles: [],
    popups: [],
    player: { angle: -Math.PI / 2, x: 0, y: 0, cooldown: 0, invulnerable: 0, recoil: 0 },
    chain: 0,
    chainTimer: 0,
    bestChain: 0,
    flare: 0,
    shockwave: null,
    shake: 0,
    coreFlash: 0,
    over: false,
  };
  placePlayer(state.player);
  startWave(state);
  return state;
}

function placePlayer(player) {
  player.x = CENTER.x + Math.cos(player.angle) * PLAYER.orbit;
  player.y = CENTER.y + Math.sin(player.angle) * PLAYER.orbit;
}

function startWave(state) {
  state.wave += 1;
  state.plan = planWave(state.wave, state.rng);
  state.spawnClock = WAVE.bannerTime;
  state.banner = { ...waveTitle(state.wave), age: 0 };
}

/**
 * Advance the game by `dt`. `controls` is { steer: -1|0|1, target: angle|null, fire, flare }:
 * steer turns the warden directly, otherwise it turns toward `target` (the mouse). Returns a
 * bitmask of EVENT_* flags for sound and screen effects.
 */
export function stepWorld(state, dt, controls) {
  let events = 0;
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 2.5);
  state.coreFlash = Math.max(0, state.coreFlash - dt * 2);
  stepParticles(state.particles, dt);
  stepPopups(state.popups, dt);
  if (state.banner) {
    state.banner.age += dt;
    if (state.banner.age > WAVE.bannerTime + 0.6) state.banner = null;
  }
  if (state.over) return events;

  events |= movePlayer(state, dt, controls);
  events |= spawnThreats(state, dt);
  events |= moveShots(state, dt);
  events |= moveEnemies(state, dt);
  events |= runShockwave(state, dt);

  if (state.chainTimer > 0) {
    state.chainTimer -= dt;
    if (state.chainTimer <= 0) state.chain = 0;
  }

  if (state.lives <= 0) {
    state.over = true;
    state.lives = 0;
    burst(state.particles, state.rng, CENTER.x, CENTER.y, PALETTE.danger, 90, 520);
    return events | EVENT_OVER;
  }

  if (state.plan.length === 0 && state.enemies.length === 0 && state.bolts.length === 0) {
    const bonus = WAVE.clearBonusPerWave * state.wave;
    state.score += bonus;
    popup(state.popups, CENTER.x, CENTER.y - 70, `WAVE CLEAR +${bonus}`, PALETTE.good);
    if (state.wave % LIVES.bonusEvery === 0 && state.lives < LIVES.max) {
      state.lives += 1;
      popup(state.popups, CENTER.x, CENTER.y - 44, '+1 CORE', PALETTE.ring);
      events |= EVENT_BONUS;
    }
    startWave(state);
    events |= EVENT_WAVE;
  }
  return events;
}

function movePlayer(state, dt, controls) {
  const player = state.player;
  let turn = controls.steer || 0;
  if (turn === 0 && controls.target !== null && controls.target !== undefined) {
    const diff = wrapAngle(controls.target - player.angle);
    const maxStep = PLAYER.turnSpeed * dt;
    turn = Math.abs(diff) <= maxStep ? diff / maxStep : Math.sign(diff);
  }
  player.angle = wrapAngle(player.angle + turn * PLAYER.turnSpeed * dt);
  placePlayer(player);
  player.cooldown -= dt;
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.recoil = Math.max(0, player.recoil - dt * 8);

  let events = 0;
  if (controls.fire && player.cooldown <= 0) {
    player.cooldown = PLAYER.fireInterval;
    player.recoil = 1;
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    state.bullets.push({ x: player.x + dirX * 18, y: player.y + dirY * 18, vx: dirX * BULLET.speed, vy: dirY * BULLET.speed });
    events |= EVENT_SHOT;
  }
  if (controls.flare && state.flare >= 1 && !state.shockwave) {
    state.flare = 0;
    state.shockwave = { radius: CORE.radius, hit: new Set() };
    state.shake = Math.max(state.shake, 0.6);
    events |= EVENT_FLARE;
  }
  return events;
}

function spawnThreats(state, dt) {
  if (state.plan.length === 0) return 0;
  state.spawnClock -= dt;
  const scale = speedScaleForWave(state.wave);
  while (state.plan.length > 0 && state.spawnClock <= 0) {
    const next = state.plan.shift();
    state.enemies.push(createEnemy(next.kind, next.angle, SPAWN_DISTANCE, scale, CENTER));
    if (state.plan.length > 0) state.spawnClock += state.plan[0].delay;
  }
  return 0;
}

function onScreen(x, y, margin) {
  return x > -margin && y > -margin && x < FIELD.width + margin && y < FIELD.height + margin;
}

function moveShots(state, dt) {
  let events = 0;
  let keep = 0;
  for (const bullet of state.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    let spent = !onScreen(bullet.x, bullet.y, 40);
    for (const enemy of state.enemies) {
      if (spent || !enemy.alive) continue;
      if (Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y) <= enemy.radius + BULLET.radius) {
        spent = true;
        enemy.hp -= BULLET.damage;
        enemy.flash = 0.08;
        burst(state.particles, state.rng, bullet.x, bullet.y, PALETTE.bullet, 3, 160);
        if (enemy.hp <= 0) events |= killEnemy(state, enemy, true);
      }
    }
    if (!spent) state.bullets[keep++] = bullet;
  }
  state.bullets.length = keep;

  keep = 0;
  const player = state.player;
  let struck = false;
  for (const bolt of state.bolts) {
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    if (!onScreen(bolt.x, bolt.y, 30)) continue;
    if (Math.hypot(bolt.x - player.x, bolt.y - player.y) <= PLAYER.radius + BOLT.radius) {
      if (player.invulnerable <= 0) struck = true;
      continue;
    }
    if (Math.hypot(bolt.x - CENTER.x, bolt.y - CENTER.y) <= CORE.radius) continue; // the core shrugs bolts off
    state.bolts[keep++] = bolt;
  }
  state.bolts.length = keep;
  // Hurt after the sweep: hurt() clears every bolt, which must not happen mid-loop.
  if (struck) events |= hurt(state, player.x, player.y, 'BOLT HIT');
  return events;
}

function moveEnemies(state, dt) {
  let events = 0;
  const player = state.player;
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const bolt = stepEnemy(enemy, dt, CENTER, player, BOLT.speed * speedScaleForWave(state.wave));
    if (bolt) state.bolts.push(bolt);
    const toCore = Math.hypot(enemy.x - CENTER.x, enemy.y - CENTER.y);
    if (toCore <= CORE.radius + enemy.radius) {
      enemy.alive = false;
      events |= hurt(state, enemy.x, enemy.y, 'CORE BREACH');
      state.coreFlash = 1;
      continue;
    }
    if (Math.hypot(enemy.x - player.x, enemy.y - player.y) <= enemy.radius + PLAYER.radius && player.invulnerable <= 0) {
      enemy.alive = false;
      burst(state.particles, state.rng, enemy.x, enemy.y, KINDS[enemy.kind].color, 18, 300);
      events |= hurt(state, player.x, player.y, 'COLLISION');
    }
  }
  state.enemies = state.enemies.filter((e) => e.alive);
  return events;
}

function runShockwave(state, dt) {
  const wave = state.shockwave;
  if (!wave) return 0;
  let events = 0;
  wave.radius += FLARE.speed * dt;
  for (const enemy of state.enemies) {
    if (!enemy.alive || wave.hit.has(enemy)) continue;
    const distance = Math.hypot(enemy.x - CENTER.x, enemy.y - CENTER.y);
    if (distance <= wave.radius) {
      wave.hit.add(enemy);
      events |= killEnemy(state, enemy, false);
    }
  }
  state.bolts = state.bolts.filter((b) => Math.hypot(b.x - CENTER.x, b.y - CENTER.y) > wave.radius);
  state.enemies = state.enemies.filter((e) => e.alive);
  if (wave.radius >= FLARE.reach) state.shockwave = null;
  return events;
}

/** Score a kill: base points x distance zone x chain. A shot kill also charges the flare. */
function killEnemy(state, enemy, byShot) {
  enemy.alive = false;
  const spec = KINDS[enemy.kind];
  const distance = Math.hypot(enemy.x - CENTER.x, enemy.y - CENTER.y);
  const zone = zoneMultiplier(distance);
  state.chain += 1;
  state.chainTimer = CHAIN.window;
  state.bestChain = Math.max(state.bestChain, state.chain);
  const multiplier = zone * chainMultiplier(state.chain);
  const gained = spec.points * multiplier;
  state.score += gained;
  state.kills += 1;
  if (byShot) state.flare = Math.min(1, state.flare + FLARE.perKill * zone);
  burst(state.particles, state.rng, enemy.x, enemy.y, spec.color, enemy.kind === 'shell' ? 30 : 16, 340);
  popup(state.popups, enemy.x, enemy.y - enemy.radius, multiplier > 1 ? `+${gained} x${multiplier}` : `+${gained}`, zone === 3 ? PALETTE.zone3 : zone === 2 ? PALETTE.accent : PALETTE.text);
  if (enemy.kind === 'splitter') {
    const angle = Math.atan2(enemy.y - CENTER.y, enemy.x - CENTER.x);
    const scale = speedScaleForWave(state.wave) * 1.15;
    for (const offset of [-0.18, 0.18]) state.enemies.push(createEnemy('mote', angle + offset, distance + 6, scale, CENTER));
  }
  return EVENT_KILL;
}

function hurt(state, x, y, reason) {
  state.lives -= 1;
  state.chain = 0;
  state.chainTimer = 0;
  state.player.invulnerable = PLAYER.invulnerable;
  state.shake = 1;
  burst(state.particles, state.rng, x, y, PALETTE.danger, 34, 420);
  popup(state.popups, x, y - 24, reason, PALETTE.danger);
  // Breathing room: push nearby threats back out so a hit never chains into a second one.
  for (const enemy of state.enemies) {
    const dx = enemy.x - CENTER.x;
    const dy = enemy.y - CENTER.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 300) {
      enemy.x = CENTER.x + (dx / d) * (d + 140);
      enemy.y = CENTER.y + (dy / d) * (d + 140);
    }
  }
  state.bolts.length = 0;
  return EVENT_HURT;
}
