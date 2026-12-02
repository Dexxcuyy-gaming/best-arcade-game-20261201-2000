// The player ship: moves, aims at the mouse, fires, and carries the
// temporary effects (shield, rapid fire, invulnerability after a hit).

import { ARENA, PLAYER } from './config.js';

export function createPlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.height / 2 + 120,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireCooldown: 0,
    invulnerable: 0,
    shield: false,
    rapidTimer: 0,
  };
}

export function updatePlayer(player, input, dt, fireBullet) {
  const move = input.moveVector();
  player.x += move.x * PLAYER.speed * dt;
  player.y += move.y * PLAYER.speed * dt;
  player.x = Math.max(player.radius, Math.min(ARENA.width - player.radius, player.x));
  player.y = Math.max(72 + player.radius, Math.min(ARENA.height - player.radius, player.y));

  // The ship always points at the mouse, so aiming is instant.
  player.angle = Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);

  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.rapidTimer > 0) player.rapidTimer -= dt;

  const firing = input.mouse.down || input.down('Space');
  const interval = player.rapidTimer > 0 ? PLAYER.fireInterval / 2 : PLAYER.fireInterval;
  if (firing && player.fireCooldown <= 0) {
    player.fireCooldown = interval;
    const tip = player.radius + 6;
    fireBullet(
      player.x + Math.cos(player.angle) * tip,
      player.y + Math.sin(player.angle) * tip,
      Math.cos(player.angle) * PLAYER.bulletSpeed,
      Math.sin(player.angle) * PLAYER.bulletSpeed,
    );
    return true;
  }
  return false;
}
