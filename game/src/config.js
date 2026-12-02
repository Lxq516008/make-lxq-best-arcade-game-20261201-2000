// Corewarden: every tuning number and colour in one place, so the rules and the look can be
// balanced without hunting through the other modules.

/** The logical playfield: everything is simulated and drawn in these units, then scaled to fit. */
export const FIELD = { width: 1280, height: 720 };
export const CENTER = { x: FIELD.width / 2, y: FIELD.height / 2 + 16 };

/** Fixed simulation step (seconds): the same inputs always give the same game. */
export const STEP = 1 / 120;

export const CORE = { radius: 44 };

export const PLAYER = {
  orbit: 150, // radius of the ring the warden runs on
  radius: 15,
  turnSpeed: 3.7, // radians per second
  fireInterval: 0.11,
  invulnerable: 1.6,
};

export const BULLET = { speed: 980, radius: 4, damage: 1 };
export const BOLT = { speed: 260, radius: 7 };

/**
 * Score zones: a kill close to the core pays more, so letting a threat in is a gamble.
 * Distances are measured from the centre of the core.
 */
export const ZONES = [
  { inside: 235, multiplier: 3, label: 'x3' },
  { inside: 330, multiplier: 2, label: 'x2' },
];

export const CHAIN = { window: 1.7, perStep: 5, maxMultiplier: 8 };

export const FLARE = { perKill: 0.075, speed: 900, reach: 520 };

export const LIVES = { start: 3, max: 5, bonusEvery: 4 };

export const WAVE = {
  bannerTime: 2.1,
  baseCount: 7,
  countPerWave: 3,
  speedPerWave: 0.065,
  clearBonusPerWave: 150,
};

export const PALETTE = {
  void: '#060914',
  deep: '#0c1430',
  grid: 'rgba(120, 160, 255, 0.08)',
  ring: '#4de1ff',
  zone3: 'rgba(255, 92, 160, 0.55)',
  zone2: 'rgba(255, 196, 70, 0.45)',
  player: '#e9fbff',
  playerGlow: '#4de1ff',
  bullet: '#bff6ff',
  bolt: '#ff3b6b',
  text: '#f4f7ff',
  dim: '#8a97c4',
  accent: '#ffd23f',
  danger: '#ff3b6b',
  good: '#5cffb0',
  coreHealthy: '#4de1ff',
  coreHurt: '#ffd23f',
  coreCritical: '#ff3b6b',
};
