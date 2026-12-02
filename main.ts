// NOVA BLITZ — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with the kit's vendored
// library, so the judge reads exactly what the game ships.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written:');
    for (const line of listProblems(out)) console.error(`  ${line}`);
    console.error(`  (buildDossier stopped at: ${err.message})`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Every problem buildDossier could refuse on, found by a plain walk of the
// output directory: too many files, too many bytes, a bad screenshot name
// or format, a missing index.html. Written here so a local run names the
// fault instead of failing silently in the grader.
function listProblems(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      entries++;
      const child = join(path, entry.name);
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(child, childRel);
      } else if (entry.isFile()) {
        bytes += statSync(child).size;
        if (Buffer.byteLength(childRel) > 1000) problems.push(`dossier cap: game/${childRel} is a path over 1000 bytes`);
      } else {
        problems.push(`dossier: game/${childRel} is not a plain file`);
      }
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    problems.push('dossier: game/ is missing or unreadable');
  }
  if (entries > 993) problems.push(`dossier cap: game/ has ${entries} entries (max 993)`);
  if (bytes > 50331648) problems.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('dossier: game/index.html is missing');

  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: bad name`);
      }
      if (statSync(path).size > 262144) problems.push(`dossier cap: screenshots/${name} is over 256 KiB`);
      const head = readFileSync(path).subarray(0, 3);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
    }
  } catch {
    problems.push('dossier: screenshots/ is missing or unreadable');
  }
  return problems;
}
