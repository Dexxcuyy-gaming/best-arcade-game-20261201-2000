// Particles, star shards, power-up drops and floating score text — the
// juice that makes a kill feel like a kill.

import { COLORS } from './config.js';
import { makeRandom } from './random.js';

export function burst(particles, x, y, color, count, speed, rng) {
  for (let i = 0; i < count; i++) {
    const angle = rng.angle();
    const v = rng.range(speed * 0.3, speed);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: rng.range(0.3, 0.7),
      maxLife: 0.7,
      color,
      size: rng.range(3, 7),
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function dropShards(shards, x, y, count, rng) {
  for (let i = 0; i < count; i++) {
    const angle = rng.angle();
    const v = rng.range(40, 140);
    shards.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      radius: 8,
      life: 6,
      spin: rng.range(-4, 4),
      angle: rng.angle(),
    });
  }
}

export function updateShards(shards, player, dt, onCollect) {
  for (let i = shards.length - 1; i >= 0; i--) {
    const s = shards[i];
    s.life -= dt;
    s.angle += s.spin * dt;
    // Shards drift toward the player once close: collecting feels generous.
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 130) {
      s.vx += (dx / dist) * 500 * dt;
      s.vy += (dy / dist) * 500 * dt;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.94;
    s.vy *= 0.94;
    if (dist < player.radius + s.radius + 6) {
      shards.splice(i, 1);
      onCollect(s);
    } else if (s.life <= 0) {
      shards.splice(i, 1);
    }
  }
}

export function spawnPowerup(powerups, x, y, kind, rng) {
  powerups.push({
    x,
    y,
    kind,
    radius: 16,
    life: 9,
    bob: rng.range(0, Math.PI * 2),
  });
}

export function updatePowerups(powerups, player, dt, onCollect) {
  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.life -= dt;
    p.bob += dt * 3;
    p.y += Math.sin(p.bob) * 12 * dt;
    const dist = Math.hypot(player.x - p.x, player.y - p.y);
    if (dist < player.radius + p.radius + 4) {
      powerups.splice(i, 1);
      onCollect(p);
    } else if (p.life <= 0) {
      powerups.splice(i, 1);
    }
  }
}

export function addFloat(floats, x, y, text, color) {
  floats.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

export function updateFloats(floats, dt) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.y -= 42 * dt;
    f.life -= dt;
    if (f.life <= 0) floats.splice(i, 1);
  }
}

export function powerupColor(kind) {
  if (kind === 'shield') return COLORS.shield;
  if (kind === 'rapid') return COLORS.splitter;
  return COLORS.bomb;
}
