// NOVA BLITZ — entry point. Runs the loop, wires input, audio and the
// world together, and renders every frame. With ?shot= in the URL it
// shows one frozen, deterministic frame for the screenshots instead.

import { ARENA } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, updateWorld } from './world.js';
import { render } from './render.js';
import { buildShotWorld, shotParams } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = ARENA.width;
canvas.height = ARENA.height;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();
const params = shotParams();

let world;
let frozen = false;
if (params.shot) {
  world = buildShotWorld(params.shot, params.seed);
  frozen = true;
} else {
  world = createWorld();
}

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

let last = performance.now();
let firstFrame = true;

// A read-only snapshot for play-testing: screen, score, wave, lives,
// combo, kills, how many enemies, bullets and shards are live, and the
// nearest enemy, so a test driver can aim at it.
function publishState() {
  let nearest = null;
  let nearestDist = Infinity;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - world.player.x, e.y - world.player.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = { x: Math.round(e.x), y: Math.round(e.y) };
    }
  }
  window.__nova = {
    screen: world.screen,
    score: world.score,
    wave: world.wave,
    lives: world.lives,
    combo: world.combo,
    kills: world.kills,
    enemies: world.enemies.length,
    bullets: world.bullets.length,
    shards: world.shards.length,
    orbs: world.enemyBullets.length,
    player: { x: Math.round(world.player.x), y: Math.round(world.player.y) },
    nearestEnemy: nearest,
  };
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  if (!frozen) {
    updateWorld(world, input, audio, dt);
    input.drain();
  }
  render(ctx, world);
  publishState();
  if (firstFrame) {
    firstFrame = false;
    if (frozen) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
