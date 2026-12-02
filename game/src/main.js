// Corewarden's main loop: owns the screens (title, play, pause, game over), feeds input to the
// world at a fixed step, plays sounds for the world's events and draws each frame letterboxed.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { drawBanner, drawHud } from './hud.js';
import { createInput } from './input.js';
import { pilotControls } from './pilot.js';
import { drawWorld } from './render.js';
import { drawGameOver, drawPause, drawTitle } from './screens.js';
import { SCENE_OVER, SCENE_PLAY, SCENE_TITLE, stageShot } from './shots.js';
import { createWorld, EVENT_BONUS, EVENT_FLARE, EVENT_HURT, EVENT_KILL, EVENT_OVER, EVENT_SHOT, EVENT_WAVE } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);

const BEST_KEY = 'corewarden.best';
let best = 0;
try {
  best = Number(localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}

const world = createWorld(seed);
const audio = createAudio();
const input = createInput(canvas);
let scene = SCENE_TITLE;
let paused = false;
let clock = 0;
let last = performance.now();
let lastWave = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function say(text) {
  status.textContent = text;
}

function startGame() {
  audio.unlock();
  world.reset(Math.floor(Math.random() * 1e9));
  scene = SCENE_PLAY;
  paused = false;
  lastWave = 0;
  say('Wave 1. Hold the ring.');
}

function saveBest() {
  if (world.state.score <= best) return;
  best = world.state.score;
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Private mode: the best score lasts this visit only.
  }
}

function playSounds(events) {
  const s = world.state;
  if (events & EVENT_SHOT) audio.shot();
  if (events & EVENT_KILL) audio.kill(s.chain);
  if (events & EVENT_HURT) audio.hurt();
  if (events & EVENT_FLARE) audio.flare();
  if (events & EVENT_BONUS) audio.bonus();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) audio.over();
}

function update(dt) {
  if (scene === SCENE_TITLE) {
    world.step(dt, pilotControls(world.state, 1));
    if (world.state.over) world.reset(world.seed + 1);
    if (input.tapped('Enter', 'Space', 'MouseClick')) startGame();
    return;
  }
  if (scene === SCENE_OVER) {
    world.step(dt, { steer: 0, target: null, fire: false, flare: false });
    if (input.tapped('Enter', 'Space', 'MouseClick', 'KeyR')) startGame();
    return;
  }
  if (input.tapped('KeyP', 'Escape')) paused = !paused;
  if (input.tapped('KeyM')) say(audio.toggleMute() ? 'Sound off' : 'Sound on');
  if (input.tapped('KeyR')) {
    startGame();
    return;
  }
  if (paused) return;
  const events = world.step(dt, input.controls());
  playSounds(events);
  if (world.state.wave !== lastWave) {
    lastWave = world.state.wave;
    say(`Wave ${lastWave}`);
  }
  if (events & EVENT_OVER) {
    scene = SCENE_OVER;
    saveBest();
    say(`Core breached. Final score ${world.state.score}. Press Enter to play again.`);
  }
}

function draw() {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, FIELD.width, FIELD.height);
  ctx.clip();
  const s = world.state;
  drawWorld(ctx, s);
  if (scene === SCENE_TITLE) drawTitle(ctx, s.time, best);
  else {
    drawHud(ctx, s, Math.max(best, scene === SCENE_PLAY ? s.score : 0));
    drawBanner(ctx, s);
    if (scene === SCENE_OVER) drawGameOver(ctx, s, best, s.time);
    if (paused) drawPause(ctx);
  }
  ctx.restore();
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += elapsed;
  while (clock >= STEP) {
    update(STEP);
    // One-shot presses belong to the first step that sees them, never to every step of the frame.
    input.endFrame();
    clock -= STEP;
  }
  draw();
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: stage the scene, draw that one frame and stop.
  const staged = stageShot(shot, world);
  scene = staged.scene;
  best = staged.best;
  draw();
  window.__shotReady = true;
} else {
  say('Corewarden. Press Enter or click to start.');
  requestAnimationFrame(frame);
}
