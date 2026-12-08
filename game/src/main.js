// Harbour Lights FC vs Cliffside Rovers — main loop.
// Boots the canvas, wires input, runs a fixed-step update and renders.
// ?shot=...&seed=... selects a deterministic screenshot state (see shots.js);
// without it the game starts on the title screen and waits for Enter/click.
import { CFG } from './config.js';
import { mulberry32, parseSeed, parseShot } from './rng.js';
import { createMatch, startMatch, update } from './world.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { setupShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.canvasW;
canvas.height = CFG.canvasH;

const seed = parseSeed(window.location.search);
const rng = mulberry32(seed);
const shot = parseShot(window.location.search);
const hasShot = new URLSearchParams(window.location.search).has('shot');

let match;
if (hasShot) {
  match = setupShot(shot, seed, rng);
} else {
  match = createMatch(seed, rng);
}
const input = createInput(canvas);

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  elapsed += dt;
  acc += dt;
  // Start / restart.
  if (input.startPressed) {
    input.startPressed = false;
    if (match.phase === 'title') startMatch(match, rng);
    else if (match.phase === 'end') {
      match = createMatch(seed, mulberry32(seed + 7));
      startMatch(match, rng);
    }
  }
  // Click on the title / end screen also starts.
  if (input.actionPressed && (match.phase === 'title' || match.phase === 'end')) {
    input.actionPressed = false;
    if (match.phase === 'title') startMatch(match, rng);
    else {
      match = createMatch(seed, mulberry32(seed + 7));
      startMatch(match, rng);
    }
  }
  if (input.keys.has('KeyM')) {
    input.keys.delete('KeyM');
    const muted = sfx.toggleMute();
    match.message = muted ? 'Sound off (M to turn on)' : 'Sound on';
    match.messageT = 1.5;
  }
  while (acc >= STEP) {
    update(match, STEP, input, rng);
    acc -= STEP;
  }
  render(ctx, match, elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
