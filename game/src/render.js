// Every pixel of NOVA BLITZ: the bright sky arena, the HUD, the ships and
// the screens. All art is drawn in code — no image files.

import { ARENA, COLORS, PLAYER } from './config.js';
import { powerupColor } from './fx.js';

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function star(ctx, x, y, r, points, inner, rotation) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? r : inner;
    const a = rotation + (i * Math.PI) / points;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function heart(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-7, -4, -11, 2, 0, 9);
  ctx.bezierCurveTo(11, 2, 7, -4, 0, 3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  // A slow sun glow and a white grid keep the arena bright and readable.
  const sun = ctx.createRadialGradient(1060, 130, 10, 1060, 130, 260);
  sun.addColorStop(0, 'rgba(255, 244, 180, 0.85)');
  sun.addColorStop(1, 'rgba(255, 244, 180, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(800, 0, 480, 400);
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= ARENA.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x, ARENA.height);
    ctx.stroke();
  }
  for (let y = 64; y <= ARENA.height; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA.width, y);
    ctx.stroke();
  }
  void time;
}

function drawHud(ctx, world) {
  ctx.fillStyle = COLORS.hudBar;
  ctx.fillRect(0, 0, ARENA.width, 64);
  ctx.textBaseline = 'middle';
  // Lives, top left, as hearts.
  for (let i = 0; i < PLAYER.maxLives; i++) {
    heart(ctx, 34 + i * 34, 32, 13, i < world.lives ? '#ff3b5c' : 'rgba(255,255,255,0.25)');
  }
  // Score, top centre, big.
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCORE', ARENA.width / 2, 16);
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(world.score), ARENA.width / 2, 42);
  // Combo, under the score when it is above x1.
  if (world.combo > 1) {
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${world.combo}`, ARENA.width / 2 + 150, 42);
  }
  // Wave, top right.
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WAVE', ARENA.width - 30, 16);
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(world.wave), ARENA.width - 30, 42);
  ctx.textAlign = 'left';
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (p.invulnerable > 0 && Math.floor(p.invulnerable * 12) % 2 === 0) return; // blink while safe
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.playerDark;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-14, -14);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-14, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.playerCore;
  circle(ctx, 4, 0, 6);
  ctx.fill();
  ctx.restore();
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = COLORS.shield;
    ctx.lineWidth = 3;
    circle(ctx, p.x, p.y, p.radius + 8);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.playerDark;
  if (e.kind === 'chaser') {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.color;
    star(ctx, 0, 0, e.radius, 5, e.radius * 0.45, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    circle(ctx, 0, 0, 5);
    ctx.fill();
  } else if (e.kind === 'spinner') {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    star(ctx, 0, 0, e.radius * 0.55, 3, e.radius * 0.25, 0);
    ctx.fill();
  } else if (e.kind === 'splitter') {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.color;
    ctx.fillRect(-e.radius * 0.8, -e.radius * 0.8, e.radius * 1.6, e.radius * 1.6);
    ctx.strokeRect(-e.radius * 0.8, -e.radius * 0.8, e.radius * 1.6, e.radius * 1.6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-e.radius * 0.4, -e.radius * 0.4, e.radius * 0.8, e.radius * 0.8);
  } else {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.radius, 0);
    ctx.lineTo(-e.radius * 0.8, -e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.8, e.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBullets(ctx, world) {
  for (const b of world.bullets) {
    const angle = Math.atan2(b.vy, b.vx);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(angle);
    ctx.fillStyle = COLORS.bullet;
    ctx.strokeStyle = COLORS.bulletEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  for (const b of world.enemyBullets) {
    ctx.save();
    ctx.fillStyle = COLORS.orb;
    ctx.strokeStyle = COLORS.playerDark;
    ctx.lineWidth = 2;
    circle(ctx, b.x, b.y, b.radius);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    circle(ctx, b.x, b.y, 3.5);
    ctx.fill();
    ctx.restore();
  }
}

function drawShards(ctx, world, time) {
  for (const s of world.shards) {
    const alpha = s.life < 1.5 ? 0.35 + 0.65 * Math.abs(Math.sin(time * 8)) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.shard;
    ctx.strokeStyle = COLORS.playerDark;
    ctx.lineWidth = 2;
    star(ctx, s.x, s.y, 11, 4, 4, s.angle);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPowerups(ctx, world) {
  for (const p of world.powerups) {
    ctx.save();
    ctx.fillStyle = powerupColor(p.kind);
    ctx.strokeStyle = COLORS.playerDark;
    ctx.lineWidth = 3;
    circle(ctx, p.x, p.y, p.radius);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.kind === 'shield' ? 'S' : p.kind === 'rapid' ? 'R' : 'B', p.x, p.y + 1);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    circle(ctx, p.x, p.y, p.size);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloats(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.playerDark;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 35, 61, 0.92)';
  ctx.strokeStyle = COLORS.hudAccent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 96px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.playerDark;
  ctx.strokeText('NOVA BLITZ', ARENA.width / 2, 190);
  const grad = ctx.createLinearGradient(0, 140, 0, 240);
  grad.addColorStop(0, '#ffd21f');
  grad.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = grad;
  ctx.fillText('NOVA BLITZ', ARENA.width / 2, 190);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('Shoot everything. Grab the shards. Chain the combo.', ARENA.width / 2, 262);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to fly  •  mouse to aim  •  hold click or SPACE to fire', ARENA.width / 2, 320);
  ctx.fillText('Graze an enemy orb for bonus points  •  P pause  •  M mute  •  R restart', ARENA.width / 2, 352);
  if (world.best > 0) {
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillStyle = COLORS.playerCore;
    ctx.fillText(`BEST  ${world.best}`, ARENA.width / 2, 412);
  }
  const pulse = 0.85 + 0.15 * Math.sin(world.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.playerDark;
  ctx.strokeText('PRESS ENTER OR CLICK TO START', ARENA.width / 2, 500);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS ENTER OR CLICK TO START', ARENA.width / 2, 500);
  ctx.restore();
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 35, 61, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  panel(ctx, ARENA.width / 2 - 220, 260, 440, 180);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText('PAUSED', ARENA.width / 2, 320);
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('Press P to keep flying', ARENA.width / 2, 390);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 35, 61, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  panel(ctx, ARENA.width / 2 - 300, 150, 600, 420);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff5a3c';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('GAME OVER', ARENA.width / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(world.deathReason, ARENA.width / 2, 282);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText(String(world.score), ARENA.width / 2, 388);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`Wave ${world.wave}  •  ${world.kills} destroyed  •  Best ${world.best}`, ARENA.width / 2, 446);
  if (world.newBest) {
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST! ★', ARENA.width / 2, 486);
  }
  const pulse = 0.85 + 0.15 * Math.sin(world.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', ARENA.width / 2, 530);
  ctx.restore();
  ctx.restore();
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world.time);
  if (world.screen === 'title') {
    drawTitle(ctx, world);
    ctx.restore();
    return;
  }
  drawShards(ctx, world, world.time);
  drawPowerups(ctx, world);
  for (const e of world.enemies) drawEnemy(ctx, e);
  drawBullets(ctx, world);
  if (world.screen !== 'over') drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawFloats(ctx, world);
  drawHud(ctx, world);
  if (world.screen === 'paused') drawPaused(ctx);
  if (world.screen === 'over') drawGameOver(ctx, world);
  ctx.restore();
}
