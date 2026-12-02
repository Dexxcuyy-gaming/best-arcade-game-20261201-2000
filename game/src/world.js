// The game itself: screens, waves, collisions, scoring, combo and lives.
// One rule, learned in ten seconds: shoot everything, grab the shards.
// The depth is the combo: kills chain it up, waiting lets it fall, and a
// graze — an enemy orb passing close without hitting — pays for the risk.

import { ARENA, COLORS, ENEMIES, PLAYER, POWERUPS, SCORING, waveComposition } from './config.js';
import { createPlayer, updatePlayer } from './player.js';
import { spawnAtEdge, spawnEnemy, updateEnemy } from './enemies.js';
import { addFloat, burst, dropShards, spawnPowerup, updateFloats, updateParticles, updatePowerups, updateShards } from './fx.js';
import { makeRandom } from './random.js';

const BEST_KEY = 'nova-blitz-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode or no storage: the best score just does not persist.
  }
}

export function createWorld() {
  return {
    screen: 'title',
    time: 0,
    score: 0,
    best: loadBest(),
    wave: 0,
    lives: PLAYER.maxLives,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    player: createPlayer(),
    bullets: [],
    enemyBullets: [],
    enemies: [],
    shards: [],
    powerups: [],
    particles: [],
    floats: [],
    spawnQueue: [],
    spawnTimer: 0,
    wavePhase: 'idle',
    breatherTimer: 0,
    shake: 0,
    hitstop: 0,
    deathReason: '',
    rng: makeRandom(),
    newBest: false,
  };
}

export function startGame(world) {
  const fresh = createWorld();
  fresh.screen = 'playing';
  fresh.best = world.best;
  Object.assign(world, fresh);
  startWave(world, 1);
}

function startWave(world, n) {
  world.wave = n;
  const mix = waveComposition(n);
  const queue = [];
  for (let i = 0; i < mix.chasers; i++) queue.push('chaser');
  for (let i = 0; i < mix.spinners; i++) queue.push('spinner');
  for (let i = 0; i < mix.splitters; i++) queue.push('splitter');
  // Shuffle so the wave never arrives in the same order twice.
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(world.rng.next() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  world.spawnQueue = queue;
  world.spawnTimer = 0.6;
  world.wavePhase = 'spawning';
}

function addScore(world, base) {
  const gained = base * world.combo;
  world.score += gained;
  return gained;
}

function hurtPlayer(world, audio, reason) {
  if (world.player.invulnerable > 0) return;
  if (world.player.shield) {
    world.player.shield = false;
    world.player.invulnerable = 1.2;
    burst(world.particles, world.player.x, world.player.y, COLORS.shield, 18, 260, world.rng);
    addFloat(world.floats, world.player.x, world.player.y - 30, 'SHIELD DOWN', COLORS.shield);
    audio.hurt();
    return;
  }
  world.lives -= 1;
  world.player.invulnerable = PLAYER.invulnerableSeconds;
  world.combo = 1;
  world.comboTimer = 0;
  world.shake = 14;
  world.hitstop = 0.09;
  audio.hurt();
  burst(world.particles, world.player.x, world.player.y, COLORS.playerCore, 24, 320, world.rng);
  if (world.lives <= 0) {
    world.deathReason = reason;
    world.screen = 'over';
    if (world.score > world.best) {
      world.best = world.score;
      world.newBest = true;
      saveBest(world.best);
    }
    audio.gameOver();
  }
}

function killEnemy(world, audio, index) {
  const enemy = world.enemies[index];
  world.enemies.splice(index, 1);
  world.kills += 1;
  const gained = addScore(world, enemy.score);
  addFloat(world.floats, enemy.x, enemy.y - 14, `+${gained}`, '#ffffff');
  world.combo = Math.min(world.combo + 1, SCORING.comboMax);
  world.comboTimer = SCORING.comboWindowSeconds;
  burst(world.particles, enemy.x, enemy.y, enemy.color, 16, 280, world.rng);
  dropShards(world.shards, enemy.x, enemy.y, enemy.kind === 'splitter' ? 4 : 3, world.rng);
  audio.boom();
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      world.enemies.push(spawnEnemy('mini', enemy.x + (i === 0 ? -18 : 18), enemy.y, world.rng));
    }
  } else if (world.rng.chance(POWERUPS.dropChance)) {
    spawnPowerup(world.powerups, enemy.x, enemy.y, world.rng.pick(POWERUPS.kinds), world.rng);
  }
}

function fireOrb(world, x, y, vx, vy) {
  world.enemyBullets.push({ x, y, vx, vy, radius: 9, grazed: false });
}

function updatePlaying(world, input, audio, dt) {
  world.time += dt;
  if (world.hitstop > 0) {
    world.hitstop -= dt;
    return;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }

  const fired = updatePlayer(world.player, input, dt, (x, y, vx, vy) => {
    world.bullets.push({ x, y, vx, vy, radius: PLAYER.bulletRadius, life: 1.2 });
  });
  if (fired) audio.shoot();

  // Wave spawning, one enemy at a time, so the wave arrives as a flow.
  if (world.wavePhase === 'spawning') {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const kind = world.spawnQueue.shift();
      if (kind) {
        world.enemies.push(spawnAtEdge(kind, world.rng));
        world.spawnTimer = Math.max(0.25, 0.8 - world.wave * 0.04);
      } else {
        world.wavePhase = 'fighting';
      }
    }
  }

  for (const enemy of world.enemies) {
    updateEnemy(enemy, world.player, dt, (x, y, vx, vy) => fireOrb(world, x, y, vx, vy));
  }

  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.x < -20 || b.x > ARENA.width + 20 || b.y < 60 || b.y > ARENA.height + 20 || b.life <= 0) {
      world.bullets.splice(i, 1);
    }
  }
  for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
    const b = world.enemyBullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -20 || b.x > ARENA.width + 20 || b.y < 60 || b.y > ARENA.height + 20) {
      world.enemyBullets.splice(i, 1);
    }
  }

  // Bullets vs enemies.
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    let hit = false;
    for (let j = world.enemies.length - 1; j >= 0; j--) {
      const e = world.enemies[j];
      const d = Math.hypot(b.x - e.x, b.y - e.y);
      if (d < b.radius + e.radius) {
        hit = true;
        e.hp -= 1;
        burst(world.particles, b.x, b.y, '#ffffff', 4, 160, world.rng);
        if (e.hp <= 0) killEnemy(world, audio, j);
        break;
      }
    }
    if (hit) world.bullets.splice(i, 1);
  }

  // Enemies and orbs vs the player.
  if (world.player.invulnerable <= 0) {
    for (let j = world.enemies.length - 1; j >= 0; j--) {
      const e = world.enemies[j];
      const d = Math.hypot(world.player.x - e.x, world.player.y - e.y);
      if (d < world.player.radius + e.radius - 4) {
        const kindName = e.kind === 'chaser' ? 'a chaser' : e.kind === 'spinner' ? 'a spinner' : e.kind === 'splitter' ? 'a splitter' : 'a mini mite';
        hurtPlayer(world, audio, `Ram by ${kindName}`);
        if (world.screen !== 'playing') return;
        world.enemies.splice(j, 1);
        burst(world.particles, e.x, e.y, e.color, 12, 240, world.rng);
        break;
      }
    }
    if (world.screen === 'playing') {
      for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
        const b = world.enemyBullets[i];
        const d = Math.hypot(world.player.x - b.x, world.player.y - b.y);
        if (d < world.player.radius + b.radius - 2) {
          hurtPlayer(world, audio, 'Caught by a void orb');
          if (world.screen !== 'playing') return;
          world.enemyBullets.splice(i, 1);
          break;
        }
      }
    }
  }

  // Graze: an orb passing close without hitting pays for the risk.
  for (const b of world.enemyBullets) {
    if (b.grazed) continue;
    const d = Math.hypot(world.player.x - b.x, world.player.y - b.y);
    if (d < world.player.radius + SCORING.grazeRadius) {
      b.grazed = true;
      const gained = addScore(world, SCORING.grazePoints);
      addFloat(world.floats, world.player.x, world.player.y - 28, `GRAZE +${gained}`, COLORS.shield);
      audio.graze();
    }
  }

  updateShards(world.shards, world.player, dt, () => {
    const gained = addScore(world, SCORING.shardPoints);
    addFloat(world.floats, world.player.x, world.player.y - 24, `+${gained}`, COLORS.shard);
    audio.pickup();
  });
  updatePowerups(world.powerups, world.player, dt, (p) => {
    audio.powerup();
    if (p.kind === 'shield') {
      world.player.shield = true;
      addFloat(world.floats, world.player.x, world.player.y - 30, 'SHIELD!', COLORS.shield);
    } else if (p.kind === 'rapid') {
      world.player.rapidTimer = PLAYER.rapidSeconds;
      addFloat(world.floats, world.player.x, world.player.y - 30, 'RAPID FIRE!', COLORS.splitter);
    } else {
      // Bomb: clear the screen, every enemy pays out.
      addFloat(world.floats, world.player.x, world.player.y - 30, 'NOVA BOMB!', COLORS.bomb);
      world.shake = 18;
      for (let j = world.enemies.length - 1; j >= 0; j--) {
        const e = world.enemies[j];
        burst(world.particles, e.x, e.y, e.color, 10, 260, world.rng);
        addScore(world, e.score);
        world.enemies.splice(j, 1);
      }
      world.enemyBullets.length = 0;
      audio.boom();
    }
  });

  updateParticles(world.particles, dt);
  updateFloats(world.floats, dt);

  // Wave cleared: bonus, then a breather before the next wave.
  if (world.wavePhase === 'fighting' && world.enemies.length === 0 && world.spawnQueue.length === 0) {
    const bonus = SCORING.waveClearBonus * world.wave;
    world.score += bonus;
    addFloat(world.floats, ARENA.width / 2, 200, `WAVE ${world.wave} CLEAR  +${bonus}`, COLORS.hudAccent);
    audio.waveClear();
    world.wavePhase = 'breather';
    world.breatherTimer = 2.5;
  }
  if (world.wavePhase === 'breather') {
    world.breatherTimer -= dt;
    if (world.breatherTimer <= 0) startWave(world, world.wave + 1);
  }
}

export function updateWorld(world, input, audio, dt) {
  if (world.screen === 'title') {
    if (input.pressed('Enter') || input.pressed('Space') || input.mouse.down) {
      audio.unlock();
      startGame(world);
    }
    return;
  }
  if (world.screen === 'paused') {
    if (input.pressed('KeyP') || input.pressed('Escape')) world.screen = 'playing';
    return;
  }
  if (world.screen === 'over') {
    if (input.pressed('KeyR') || input.pressed('Enter') || input.pressed('Space')) {
      audio.unlock();
      startGame(world);
    }
    return;
  }
  if (input.pressed('KeyP') || input.pressed('Escape')) {
    world.screen = 'paused';
    return;
  }
  if (input.pressed('KeyM')) audio.toggleMute();
  updatePlaying(world, input, audio, dt);
}
