// Deterministic screenshot states. Open the game with ?shot=start, play,
// action or over (and &seed=N) and it lands on that exact frame, then sets
// window.__shotReady so the screenshot driver knows the frame is done.
// Normal play (no query) is untouched.

import { ARENA, COLORS } from './config.js';
import { createWorld } from './world.js';
import { spawnEnemy } from './enemies.js';
import { makeRandom } from './random.js';
import { burst, dropShards } from './fx.js';

export function shotParams() {
  const query = new URLSearchParams(window.location.search);
  return {
    shot: query.get('shot'),
    seed: Number(query.get('seed') || 7),
  };
}

function placeEnemies(world, kinds, rng) {
  for (const kind of kinds) {
    const edge = rng.int(0, 3);
    let x;
    let y;
    if (edge === 0) {
      x = rng.range(120, ARENA.width - 120);
      y = rng.range(140, 320);
    } else if (edge === 1) {
      x = rng.range(120, ARENA.width - 120);
      y = rng.range(420, 640);
    } else if (edge === 2) {
      x = rng.range(80, 320);
      y = rng.range(160, 620);
    } else {
      x = rng.range(960, 1200);
      y = rng.range(160, 620);
    }
    world.enemies.push(spawnEnemy(kind, x, y, rng));
  }
}

export function buildShotWorld(shot, seed) {
  const rng = makeRandom(seed);
  const world = createWorld();
  if (shot === 'start') {
    world.screen = 'title';
    world.time = 1.2;
    return world;
  }
  if (shot === 'over') {
    world.screen = 'over';
    world.score = 7340;
    world.wave = 6;
    world.kills = 87;
    world.lives = 0;
    world.best = 7340;
    world.newBest = true;
    world.deathReason = 'Ram by a chaser';
    world.time = 0.5;
    return world;
  }
  // play and action: mid-fight states with real enemies, bullets, shards.
  world.screen = 'playing';
  world.player.x = 560;
  world.player.y = 430;
  world.player.angle = -0.5;
  if (shot === 'action') {
    world.wave = 5;
    world.score = 5120;
    world.lives = 2;
    world.combo = 6;
    world.comboTimer = 3.1;
    world.kills = 64;
    world.time = 3.4;
    placeEnemies(world, ['chaser', 'chaser', 'spinner', 'splitter', 'mini', 'mini', 'chaser'], rng);
    world.enemyBullets.push({ x: 700, y: 300, vx: -140, vy: 120, radius: 9, grazed: false });
    world.enemyBullets.push({ x: 880, y: 480, vx: -160, vy: -60, radius: 9, grazed: false });
    world.powerups.push({ x: 900, y: 220, kind: 'rapid', radius: 16, life: 8, bob: 0.4 });
    dropShards(world.shards, 640, 380, 5, rng);
    burst(world.particles, 760, 340, COLORS.chaser, 10, 220, rng);
  } else {
    // The cover: the busiest honest frame — a full bullet stream, mites
    // closing in from every side, shards and a fresh kill bursting.
    world.wave = 3;
    world.score = 2450;
    world.lives = 3;
    world.combo = 4;
    world.comboTimer = 2.6;
    world.kills = 31;
    world.time = 2.1;
    placeEnemies(world, ['chaser', 'chaser', 'chaser', 'spinner', 'spinner', 'splitter', 'mini', 'mini'], rng);
    // A stream of bullets fanning out from the ship toward the pack.
    const shots = [
      [620, 400, 660, -360], [600, 420, 700, -200], [640, 440, 620, -420],
      [660, 380, 720, -300], [580, 400, 680, -280], [640, 460, 640, -380],
      [680, 420, 700, -120], [600, 460, 660, -320],
    ];
    for (const [x, y, vx, vy] of shots) {
      world.bullets.push({ x, y, vx, vy, radius: 6, life: 1 });
    }
    world.enemyBullets.push({ x: 760, y: 260, vx: -160, vy: 120, radius: 9, grazed: false });
    world.enemyBullets.push({ x: 900, y: 520, vx: -180, vy: -80, radius: 9, grazed: false });
    dropShards(world.shards, 700, 420, 5, rng);
    dropShards(world.shards, 840, 300, 4, rng);
    burst(world.particles, 820, 300, COLORS.spinner, 14, 240, rng);
    burst(world.particles, 420, 300, COLORS.chaser, 10, 200, rng);
    world.floats.push({ x: 820, y: 270, text: '+400', color: '#ffffff', life: 1.1, maxLife: 1.1 });
  }
  return world;
}
