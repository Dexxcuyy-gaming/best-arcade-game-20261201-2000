// The three enemy kinds, each with a readable behaviour, and the orbs the
// spinners shoot. Every enemy is a bold shape with a dark outline so it
// reads at a glance, even small on a shrunk screenshot.

import { ARENA, ENEMIES } from './config.js';
import { makeRandom } from './random.js';

export function spawnEnemy(kind, x, y, rng) {
  const def = ENEMIES[kind];
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp: def.hp,
    score: def.score,
    color: def.color,
    speed: def.speed * rng.range(0.9, 1.15),
    angle: rng.angle(),
    orbitAngle: rng.angle(),
    fireTimer: rng.range(1.2, 2.4),
    wobble: rng.range(0, Math.PI * 2),
  };
}

export function spawnAtEdge(kind, rng) {
  const margin = 40;
  const side = rng.int(0, 3);
  let x;
  let y;
  if (side === 0) {
    x = rng.range(margin, ARENA.width - margin);
    y = 72 + margin;
  } else if (side === 1) {
    x = rng.range(margin, ARENA.width - margin);
    y = ARENA.height - margin;
  } else if (side === 2) {
    x = margin;
    y = rng.range(112, ARENA.height - margin);
  } else {
    x = ARENA.width - margin;
    y = rng.range(112, ARENA.height - margin);
  }
  return spawnEnemy(kind, x, y, rng);
}

export function updateEnemy(enemy, player, dt, fireOrb) {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;

  if (enemy.kind === 'chaser' || enemy.kind === 'mini') {
    enemy.vx += nx * enemy.speed * 3.2 * dt;
    enemy.vy += ny * enemy.speed * 3.2 * dt;
    const speed = Math.hypot(enemy.vx, enemy.vy);
    const max = enemy.speed;
    if (speed > max) {
      enemy.vx = (enemy.vx / speed) * max;
      enemy.vy = (enemy.vy / speed) * max;
    }
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);
  } else if (enemy.kind === 'splitter') {
    enemy.wobble += dt * 3;
    const wob = Math.sin(enemy.wobble) * 0.6;
    enemy.x += (nx * enemy.speed + -ny * wob * 60) * dt;
    enemy.y += (ny * enemy.speed + nx * wob * 60) * dt;
    enemy.angle += dt * 2;
  } else if (enemy.kind === 'spinner') {
    // Holds a ring around the player and fires orbs from it.
    enemy.orbitAngle += dt * 0.7;
    const targetX = player.x + Math.cos(enemy.orbitAngle) * 240;
    const targetY = player.y + Math.sin(enemy.orbitAngle) * 240;
    enemy.x += (targetX - enemy.x) * Math.min(1, dt * 1.6);
    enemy.y += (targetY - enemy.y) * Math.min(1, dt * 1.6);
    enemy.angle += dt * 3;
    enemy.fireTimer -= dt;
    if (enemy.fireTimer <= 0 && dist < 560) {
      enemy.fireTimer = 2.4;
      fireOrb(enemy.x, enemy.y, nx * 200, ny * 200);
    }
  }

  enemy.x = Math.max(enemy.radius, Math.min(ARENA.width - enemy.radius, enemy.x));
  enemy.y = Math.max(72 + enemy.radius, Math.min(ARENA.height - enemy.radius, enemy.y));
}

export function makeEdgeRng(seed) {
  return makeRandom(seed);
}
