// The heads-up display: score at the top centre with the chain under it, the wave number top left,
// the core's lives top right, and the flare charge along the bottom.
import { CHAIN, FIELD, LIVES, PALETTE, WAVE } from './config.js';
import { chainMultiplier } from './world.js';
import { coreColor } from './render.js';

const FONT = '"Trebuchet MS", system-ui, sans-serif';

export function pad(score, width = 7) {
  return String(Math.floor(score)).padStart(width, '0');
}

function label(ctx, text, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawLifeIcon(ctx, x, y, filled, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13);
  }
  ctx.closePath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  if (filled) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state, best) {
  ctx.save();
  const top = ctx.createLinearGradient(0, 0, 0, 90);
  top.addColorStop(0, 'rgba(6, 9, 20, 0.85)');
  top.addColorStop(1, 'rgba(6, 9, 20, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, FIELD.width, 90);

  // Score, top centre.
  label(ctx, 'SCORE', FIELD.width / 2, 24, 14, PALETTE.dim, 'center');
  ctx.shadowColor = PALETTE.ring;
  ctx.shadowBlur = 12;
  label(ctx, pad(state.score), FIELD.width / 2, 60, 40, PALETTE.text, 'center');
  ctx.shadowBlur = 0;
  const mult = chainMultiplier(state.chain);
  if (state.chain >= 2) {
    const fill = Math.max(0, state.chainTimer / CHAIN.window);
    label(ctx, `CHAIN ${state.chain}  x${mult}`, FIELD.width / 2, 84, 16, mult > 1 ? PALETTE.accent : PALETTE.dim, 'center');
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(FIELD.width / 2 - 60, 90, 120 * fill, 3);
  }

  // Wave, top left.
  label(ctx, 'WAVE', 28, 26, 14, PALETTE.dim);
  label(ctx, String(state.wave).padStart(2, '0'), 28, 62, 38, PALETTE.accent);
  label(ctx, `BEST ${pad(best)}`, 96, 62, 15, PALETTE.dim, 'left', 'normal');
  const left = state.plan.length + state.enemies.length;
  label(ctx, `${left} THREATS LEFT`, 28, 86, 14, left > 0 ? PALETTE.text : PALETTE.good, 'left', 'normal');

  // Lives, top right: one hexagon per core life.
  label(ctx, 'CORE', FIELD.width - 28, 26, 14, PALETTE.dim, 'right');
  const color = coreColor(state.lives);
  for (let i = 0; i < LIVES.max; i += 1) {
    if (i >= LIVES.start && i >= state.lives) continue;
    drawLifeIcon(ctx, FIELD.width - 42 - i * 32, 50, i < state.lives, i < state.lives ? color : 'rgba(138, 151, 196, 0.45)');
  }

  // Flare meter, bottom centre.
  const w = 260;
  const x = FIELD.width / 2 - w / 2;
  const y = FIELD.height - 34;
  ctx.fillStyle = 'rgba(6, 9, 20, 0.7)';
  ctx.fillRect(x - 4, y - 4, w + 8, 18);
  const ready = state.flare >= 1;
  ctx.fillStyle = ready ? '#ffffff' : PALETTE.ring;
  if (ready) {
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10 + 8 * Math.sin(state.time * 8);
  }
  ctx.fillRect(x, y, w * state.flare, 10);
  ctx.shadowBlur = 0;
  label(ctx, ready ? 'FLARE READY - SHIFT / RIGHT CLICK' : 'FLARE', FIELD.width / 2, y - 10, 13, ready ? '#ffffff' : PALETTE.dim, 'center');
  ctx.restore();
}

/** The wave banner: the wave number and what is new in it, faded in and out. */
export function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b || state.over) return;
  const t = b.age;
  const alpha = Math.min(1, t * 4, Math.max(0, (WAVE.bannerTime + 0.6 - t) * 2));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(6, 9, 20, 0.55)';
  ctx.fillRect(0, FIELD.height / 2 - 150, FIELD.width, 70);
  ctx.shadowColor = PALETTE.accent;
  ctx.shadowBlur = 18;
  label(ctx, b.title, FIELD.width / 2, FIELD.height / 2 - 108, 40, PALETTE.accent, 'center');
  ctx.shadowBlur = 0;
  label(ctx, b.sub, FIELD.width / 2, FIELD.height / 2 - 86, 16, PALETTE.text, 'center', 'normal');
  ctx.restore();
}
