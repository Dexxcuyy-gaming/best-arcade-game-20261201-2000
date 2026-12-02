// NOVA BLITZ — every tunable number lives here, so the rest of the
// game never hard-codes a speed, a colour or a score value.

export const ARENA = { width: 1280, height: 720 };

// Bright sky arena: a light field with bold, dark-outlined sprites, so the
// game reads at a glance even when the screenshot is shrunk to 480px.
export const COLORS = {
  skyTop: '#5fb8f5',
  skyBottom: '#d9f2ff',
  grid: 'rgba(255, 255, 255, 0.6)',
  hudBar: '#12233d',
  hudText: '#ffffff',
  hudAccent: '#ffd21f',
  player: '#ffd21f',
  playerDark: '#1b2a4a',
  playerCore: '#ff5a3c',
  bullet: '#ffffff',
  bulletEdge: '#1b2a4a',
  chaser: '#e91e8c',
  spinner: '#7b2ff7',
  splitter: '#ff7a1a',
  mini: '#ff9d45',
  orb: '#ff2e63',
  shard: '#00c2a8',
  shield: '#2fd4ff',
  bomb: '#ff3b30',
  text: '#12233d',
};

export const PLAYER = {
  radius: 18,
  speed: 360,
  fireInterval: 0.15,
  bulletSpeed: 760,
  bulletRadius: 6,
  maxLives: 3,
  invulnerableSeconds: 2.0,
  rapidSeconds: 8,
};

export const ENEMIES = {
  chaser: { radius: 20, speed: 150, hp: 1, score: 100, color: COLORS.chaser },
  spinner: { radius: 22, speed: 95, hp: 2, score: 200, color: COLORS.spinner },
  splitter: { radius: 26, speed: 110, hp: 2, score: 150, color: COLORS.splitter },
  mini: { radius: 12, speed: 210, hp: 1, score: 50, color: COLORS.mini },
};

export const SCORING = {
  grazePoints: 25,
  grazeRadius: 30,
  waveClearBonus: 100,
  shardPoints: 10,
  comboWindowSeconds: 4,
  comboMax: 8,
};

// Wave n fields this many enemies, mixed by type; the mix shifts toward
// the tougher kinds as the waves climb.
export function waveComposition(n) {
  const total = 6 + n * 3;
  const spinners = n >= 2 ? Math.min(2 + Math.floor(n / 2), 6) : 0;
  const splitters = n >= 3 ? Math.min(1 + Math.floor(n / 3), 5) : 0;
  const chasers = Math.max(total - spinners - splitters, 3);
  return { chasers, spinners, splitters, total: chasers + spinners + splitters };
}

export const POWERUPS = {
  dropChance: 0.12,
  kinds: ['shield', 'rapid', 'bomb'],
};
