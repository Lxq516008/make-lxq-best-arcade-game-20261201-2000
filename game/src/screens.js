// The title screen, the pause card and the game-over card, drawn over the live playfield.
import { CENTER, FIELD, PALETTE } from './config.js';
import { KINDS, UNLOCK_ORDER } from './enemies.js';
import { pad } from './hud.js';

const FONT = '"Trebuchet MS", system-ui, sans-serif';

function text(ctx, value, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function veil(ctx, alpha) {
  ctx.fillStyle = `rgba(6, 9, 20, ${alpha})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function card(ctx, x, y, w, h, edge) {
  ctx.fillStyle = 'rgba(10, 16, 40, 0.9)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function logo(ctx, y, time) {
  ctx.save();
  ctx.shadowColor = PALETTE.ring;
  ctx.shadowBlur = 26 + 8 * Math.sin(time * 2);
  text(ctx, 'COREWARDEN', FIELD.width / 2, y, 84, PALETTE.text);
  ctx.restore();
  text(ctx, 'HOLD THE RING  -  GUARD THE CORE', FIELD.width / 2, y + 36, 20, PALETTE.ring);
}

/** A small legend icon for one enemy kind. */
function legendIcon(ctx, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = KINDS[kind].color;
  ctx.shadowColor = KINDS[kind].color;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  const sides = { mote: 4, weaver: 3, splitter: 12, lancer: 3, shell: 6 }[kind];
  for (let i = 0; i < sides; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / sides;
    ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, time, best) {
  veil(ctx, 0.62);
  logo(ctx, 170, time);

  card(ctx, 150, 250, 450, 290, 'rgba(77, 225, 255, 0.5)');
  text(ctx, 'HOW TO PLAY', 375, 285, 20, PALETTE.accent);
  const lines = [
    ['A / D  or  MOUSE', 'run around the ring'],
    ['SPACE  or  LEFT CLICK', 'fire outward'],
    ['SHIFT  or  RIGHT CLICK', 'flare: clear the field'],
    ['P / ESC', 'pause'],
  ];
  lines.forEach(([key, what], i) => {
    text(ctx, key, 180, 330 + i * 34, 16, PALETTE.text, 'left');
    text(ctx, what, 570, 330 + i * 34, 16, PALETTE.dim, 'right', 'normal');
  });
  text(ctx, 'Kill them close to the core for x2 and x3.', 375, 480, 15, PALETTE.zone3);
  text(ctx, 'Fast kills chain up to x8. Every hit costs a core.', 375, 506, 15, PALETTE.dim, 'center', 'normal');

  card(ctx, 680, 250, 450, 290, 'rgba(255, 210, 63, 0.45)');
  text(ctx, 'THREATS', 905, 285, 20, PALETTE.accent);
  UNLOCK_ORDER.forEach((kind, i) => {
    const y = 328 + i * 42;
    legendIcon(ctx, kind, 712, y - 6);
    text(ctx, KINDS[kind].name, 736, y, 16, KINDS[kind].color, 'left');
    text(ctx, KINDS[kind].blurb, 850, y, 14, PALETTE.dim, 'left', 'normal');
    text(ctx, `${KINDS[kind].points}`, 1105, y, 16, PALETTE.text, 'right');
  });

  const blink = 0.72 + 0.28 * Math.sin(time * 5);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS ENTER OR CLICK TO START', FIELD.width / 2, 600, 26, PALETTE.text);
  ctx.globalAlpha = 1;
  text(ctx, `BEST ${pad(best)}`, FIELD.width / 2, 640, 18, PALETTE.dim);
}

export function drawPause(ctx) {
  veil(ctx, 0.55);
  text(ctx, 'PAUSED', FIELD.width / 2, FIELD.height / 2, 60, PALETTE.text);
  text(ctx, 'P or ESC to resume', FIELD.width / 2, FIELD.height / 2 + 40, 18, PALETTE.dim, 'center', 'normal');
}

export function drawGameOver(ctx, state, best, time) {
  veil(ctx, 0.5);
  card(ctx, 340, 150, 600, 420, 'rgba(255, 59, 107, 0.7)');
  ctx.save();
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 24;
  text(ctx, 'CORE BREACHED', FIELD.width / 2, 222, 58, PALETTE.danger);
  ctx.restore();
  text(ctx, 'GAME OVER', FIELD.width / 2, 258, 20, PALETTE.dim);
  text(ctx, 'FINAL SCORE', FIELD.width / 2, 318, 18, PALETTE.dim);
  ctx.save();
  ctx.shadowColor = PALETTE.accent;
  ctx.shadowBlur = 16;
  text(ctx, pad(state.score), FIELD.width / 2, 384, 72, PALETTE.accent);
  ctx.restore();
  const newBest = state.score >= best && state.score > 0;
  text(ctx, newBest ? 'NEW BEST!' : `BEST ${pad(best)}`, FIELD.width / 2, 420, 20, newBest ? PALETTE.good : PALETTE.dim);
  const stats = [
    ['WAVE', String(state.wave)],
    ['KILLS', String(state.kills)],
    ['BEST CHAIN', String(state.bestChain)],
  ];
  stats.forEach(([name, value], i) => {
    const x = CENTER.x - 180 + i * 180;
    text(ctx, value, x, 476, 30, PALETTE.text);
    text(ctx, name, x, 500, 13, PALETTE.dim);
  });
  ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 5);
  text(ctx, 'ENTER / CLICK  -  PLAY AGAIN', FIELD.width / 2, 548, 20, PALETTE.text);
  ctx.globalAlpha = 1;
}
