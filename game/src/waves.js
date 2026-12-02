// Wave plans: which threats come, from where and how fast. Each wave adds one new kind until all
// five are in play, then the counts, speeds and formations keep climbing.
import { WAVE } from './config.js';
import { KINDS, UNLOCK_ORDER } from './enemies.js';

/** The kind a wave introduces, or null once every kind is unlocked. */
export function newKindForWave(wave) {
  return wave <= UNLOCK_ORDER.length ? UNLOCK_ORDER[wave - 1] : null;
}

export function waveTitle(wave) {
  const fresh = newKindForWave(wave);
  if (fresh) return { title: `WAVE ${wave}`, sub: `NEW THREAT: ${KINDS[fresh].name}S - ${KINDS[fresh].blurb}` };
  if (wave % 5 === 0) return { title: `WAVE ${wave}`, sub: 'SWARM WAVE - flare when they bunch up' };
  return { title: `WAVE ${wave}`, sub: 'they are faster now' };
}

export function speedScaleForWave(wave) {
  return 1 + WAVE.speedPerWave * (wave - 1);
}

/** Weighted kinds for a wave: the newest kind shows up a lot in the wave it arrives. */
function kindWeights(wave) {
  const unlocked = UNLOCK_ORDER.slice(0, Math.min(wave, UNLOCK_ORDER.length));
  return unlocked.map((kind, index) => ({
    kind,
    weight: index === unlocked.length - 1 && wave <= UNLOCK_ORDER.length ? 3 : kind === 'mote' ? 2.2 : 1.4,
  }));
}

function pickKind(weights, rng) {
  const total = weights.reduce((sum, w) => sum + w.weight, 0);
  let roll = rng.next() * total;
  for (const w of weights) {
    roll -= w.weight;
    if (roll <= 0) return w.kind;
  }
  return weights[weights.length - 1].kind;
}

/**
 * The spawn list for a wave: [{ kind, angle, delay }], `delay` being seconds after the previous
 * spawn. Threats come singly, in fans (an arc of the same kind) or, on swarm waves, in rings.
 */
export function planWave(wave, rng) {
  const plan = [];
  const weights = kindWeights(wave);
  let remaining = WAVE.baseCount + WAVE.countPerWave * (wave - 1) + (wave % 5 === 0 ? 8 : 0);
  const gap = Math.max(0.28, 1.15 - 0.07 * wave);
  while (remaining > 0) {
    const kind = pickKind(weights, rng);
    const angle = rng.range(0, Math.PI * 2);
    const roll = rng.next();
    if (wave % 5 === 0 && roll < 0.25 && remaining >= 6) {
      const size = Math.min(remaining, 8);
      for (let i = 0; i < size; i += 1) plan.push({ kind: 'mote', angle: angle + (i * Math.PI * 2) / size, delay: i === 0 ? gap * 2 : 0 });
      remaining -= size;
    } else if (wave >= 2 && roll < 0.45 && kind !== 'shell' && remaining >= 3) {
      const size = Math.min(remaining, kind === 'mote' ? 5 : 3);
      for (let i = 0; i < size; i += 1) plan.push({ kind, angle: angle + (i - (size - 1) / 2) * 0.22, delay: i === 0 ? gap * 1.6 : 0.12 });
      remaining -= size;
    } else {
      plan.push({ kind, angle, delay: gap * rng.range(0.6, 1.3) });
      remaining -= 1;
    }
  }
  plan[0].delay = 0.4;
  return plan;
}
