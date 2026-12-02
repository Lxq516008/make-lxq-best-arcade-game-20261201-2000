// Sparks, debris and floating score text. Pure data stepped by the world, so a seeded game gives
// the same explosions every time (the screenshots rely on that).

export function burst(list, rng, x, y, color, count, power) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, Math.PI * 2);
    const speed = rng.range(0.25, 1) * power;
    list.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: rng.range(0.35, 0.8),
      age: 0,
      size: rng.range(2, 5),
      color,
    });
  }
}

export function stepParticles(list, dt) {
  let keep = 0;
  for (let i = 0; i < list.length; i += 1) {
    const p = list[i];
    p.age += dt;
    if (p.age >= p.life) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.4 * dt;
    p.vy *= 1 - 2.4 * dt;
    list[keep++] = p;
  }
  list.length = keep;
}

/** A rising score label such as "+120 x3". */
export function popup(list, x, y, text, color) {
  list.push({ x, y, text, color, age: 0, life: 0.9 });
}

export function stepPopups(list, dt) {
  let keep = 0;
  for (let i = 0; i < list.length; i += 1) {
    const p = list[i];
    p.age += dt;
    p.y -= 38 * dt;
    if (p.age < p.life) list[keep++] = p;
  }
  list.length = keep;
}
