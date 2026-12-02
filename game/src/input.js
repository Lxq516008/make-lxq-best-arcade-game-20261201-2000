// Keyboard and mouse: held keys steer and fire, the mouse sets an aim angle, and one-shot presses
// (start, pause, flare) are queued so a tap between two frames is never lost.
import { CENTER, FIELD } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const taps = new Set();
  const mouse = { angle: null, fire: false, flare: false, moved: 0 };

  const keyName = (e) => e.code || e.key;
  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault();
    if (!held.has(k)) taps.add(k);
    held.add(k);
  });
  window.addEventListener('keyup', (e) => held.delete(keyName(e)));
  window.addEventListener('blur', () => held.clear());

  /** Mouse position to playfield units, through the same letterbox main.js draws with. */
  const toField = (e) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return { x: (e.clientX - rect.left - ox) / scale, y: (e.clientY - rect.top - oy) / scale };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toField(e);
    mouse.angle = Math.atan2(p.y - CENTER.y, p.x - CENTER.x);
    mouse.moved = performance.now();
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) mouse.fire = true;
    if (e.button === 2) taps.add('MouseFlare');
    taps.add('MouseClick');
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.fire = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  const any = (...keys) => keys.some((k) => held.has(k));
  return {
    /** The controls for this frame, in the shape world.step takes. */
    controls() {
      const steer = (any('KeyD', 'ArrowRight') ? 1 : 0) - (any('KeyA', 'ArrowLeft') ? 1 : 0);
      const usingMouse = steer === 0 && mouse.angle !== null;
      return {
        steer,
        target: usingMouse ? mouse.angle : null,
        fire: any('Space', 'KeyJ', 'KeyW', 'ArrowUp') || mouse.fire,
        flare: taps.has('ShiftLeft') || taps.has('ShiftRight') || taps.has('KeyK') || taps.has('MouseFlare'),
      };
    },
    tapped(...keys) {
      return keys.some((k) => taps.has(k));
    },
    /** Forget this frame's one-shot presses. */
    endFrame() {
      taps.clear();
    },
  };
}
