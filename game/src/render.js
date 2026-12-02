// Draws the playfield: the void, the score zones, the core, the warden, the threats, shots and
// effects. The HUD and the title / game-over screens are drawn on top by hud.js and screens.js.
import { CENTER, CORE, FIELD, PALETTE, PLAYER, ZONES } from './config.js';
import { KINDS } from './enemies.js';

const TAU = Math.PI * 2;

/** Fixed star dust, made once from a simple hash so every frame and every screenshot agree. */
const DUST = Array.from({ length: 140 }, (_, i) => {
  const h = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const k = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  return { x: (h - Math.floor(h)) * FIELD.width, y: (k - Math.floor(k)) * FIELD.height, r: (i % 3) * 0.5 + 0.6, tw: i * 0.7 };
});

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

export function coreColor(lives) {
  return lives >= 3 ? PALETTE.coreHealthy : lives === 2 ? PALETTE.coreHurt : PALETTE.coreCritical;
}

export function drawBackground(ctx, time) {
  ctx.fillStyle = PALETTE.void;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const g = ctx.createRadialGradient(CENTER.x, CENTER.y, 40, CENTER.x, CENTER.y, 700);
  g.addColorStop(0, '#16224d');
  g.addColorStop(0.5, PALETTE.deep);
  g.addColorStop(1, PALETTE.void);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const d of DUST) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.3 + d.tw);
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(d.x, d.y, d.r, d.r);
  }
  ctx.globalAlpha = 1;
  // Radial spokes: they make the inward dive of every threat easy to read.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * TAU;
    ctx.beginPath();
    ctx.moveTo(CENTER.x + Math.cos(a) * 70, CENTER.y + Math.sin(a) * 70);
    ctx.lineTo(CENTER.x + Math.cos(a) * 820, CENTER.y + Math.sin(a) * 820);
    ctx.stroke();
  }
}

/** The x3 and x2 score zones: dashed rings with their multiplier written on them. */
export function drawZones(ctx, time) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.font = 'bold 18px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ZONES.forEach((zone, index) => {
    const color = index === 0 ? PALETTE.zone3 : PALETTE.zone2;
    ctx.strokeStyle = color;
    ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = -time * (index === 0 ? 30 : -20);
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, zone.inside, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = index === 0 ? '#ff7ab4' : '#ffcf5c';
    for (const a of [-Math.PI / 4, (3 * Math.PI) / 4]) {
      ctx.fillText(zone.label, CENTER.x + Math.cos(a) * (zone.inside + 14), CENTER.y + Math.sin(a) * (zone.inside + 14) + 5);
    }
  });
  ctx.restore();
}

export function drawCore(ctx, state) {
  const color = coreColor(state.lives);
  const pulse = 1 + 0.05 * Math.sin(state.time * 4);
  ctx.save();
  glow(ctx, color, 40 + 30 * state.coreFlash);
  ctx.fillStyle = state.coreFlash > 0.5 ? '#ffffff' : color;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, CORE.radius * pulse, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.void;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, CORE.radius * 0.62 * pulse, 0, TAU);
  ctx.fill();
  // One bright segment per life left, turning slowly: the core shows its own health.
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  const seg = TAU / Math.max(1, state.lives);
  for (let i = 0; i < state.lives; i += 1) {
    const a = state.time * 0.8 + i * seg;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, CORE.radius * 0.38, a, a + seg * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRing(ctx, state) {
  ctx.save();
  glow(ctx, PALETTE.ring, 16);
  ctx.strokeStyle = PALETTE.ring;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, PLAYER.orbit, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawPlayer(ctx, state) {
  const p = state.player;
  if (state.over) return;
  if (p.invulnerable > 0 && Math.floor(p.invulnerable * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.translate(-p.recoil * 4, 0);
  // Aim line: where the next shot goes.
  ctx.strokeStyle = 'rgba(191, 246, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(560, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  glow(ctx, PALETTE.playerGlow, 22);
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-12, -17);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-12, 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.playerGlow;
  ctx.beginPath();
  ctx.arc(-2, 0, 4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function enemyShape(ctx, enemy) {
  const r = enemy.radius;
  ctx.beginPath();
  switch (enemy.kind) {
    case 'mote':
      ctx.moveTo(0, -r * 1.2);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r * 1.2);
      ctx.lineTo(-r, 0);
      break;
    case 'weaver':
      for (let i = 0; i < 3; i += 1) {
        const a = enemy.spin + (i * TAU) / 3;
        ctx.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
      }
      break;
    case 'splitter':
      ctx.arc(0, 0, r, 0.25, Math.PI - 0.25);
      ctx.closePath();
      ctx.moveTo(r * Math.cos(-0.25), r * Math.sin(-0.25));
      ctx.arc(0, 0, r, -0.25, Math.PI + 0.25, true);
      break;
    case 'lancer': {
      const a = Math.atan2(CENTER.y - enemy.y, CENTER.x - enemy.x);
      ctx.moveTo(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6);
      ctx.lineTo(Math.cos(a + 2.5) * r, Math.sin(a + 2.5) * r);
      ctx.lineTo(Math.cos(a + Math.PI) * r * 0.4, Math.sin(a + Math.PI) * r * 0.4);
      ctx.lineTo(Math.cos(a - 2.5) * r, Math.sin(a - 2.5) * r);
      break;
    }
    default:
      for (let i = 0; i < 6; i += 1) {
        const a = enemy.spin * 0.5 + (i * TAU) / 6;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
  }
  ctx.closePath();
}

export function drawEnemies(ctx, state) {
  for (const enemy of state.enemies) {
    const spec = KINDS[enemy.kind];
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    glow(ctx, spec.color, 18);
    ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : spec.color;
    enemyShape(ctx, enemy);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(6, 9, 20, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (enemy.maxHp > 2) {
      // Armour pips: one per hit it can still take.
      ctx.fillStyle = PALETTE.void;
      for (let i = 0; i < enemy.hp; i += 1) ctx.fillRect(-11 + i * 5, -2, 3, 4);
    }
    if (enemy.kind === 'lancer' && enemy.phase === 'aim') {
      const p = state.player;
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = PALETTE.bolt;
      ctx.globalAlpha = 0.35 + 0.4 * Math.sin(state.time * 30);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawShots(ctx, state) {
  ctx.save();
  glow(ctx, PALETTE.bullet, 12);
  ctx.strokeStyle = PALETTE.bullet;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018);
    ctx.stroke();
  }
  glow(ctx, PALETTE.bolt, 16);
  ctx.fillStyle = PALETTE.bolt;
  for (const b of state.bolts) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 7, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawEffects(ctx, state) {
  ctx.save();
  if (state.shockwave) {
    glow(ctx, '#ffffff', 30);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, state.shockwave.radius, 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.font = 'bold 18px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const p of state.popups) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

/** The whole playfield, shaken when the core is hit. */
export function drawWorld(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 9;
    ctx.translate(Math.sin(state.time * 91) * s, Math.cos(state.time * 77) * s);
  }
  drawBackground(ctx, state.time);
  drawZones(ctx, state.time);
  drawRing(ctx, state);
  drawCore(ctx, state);
  drawShots(ctx, state);
  drawEnemies(ctx, state);
  drawPlayer(ctx, state);
  drawEffects(ctx, state);
  ctx.restore();
}
