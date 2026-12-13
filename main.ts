import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, mkdirSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output'; // the grader mounts /output; local runs override it

const gameSrc = join(process.cwd(), 'game');
const shotsSrc = join(process.cwd(), 'screenshots');
const gameOut = join(outputDir, 'game');
const shotsOut = join(outputDir, 'screenshots');

mkdirSync(outputDir, { recursive: true });
cpSync(gameSrc, gameOut, { recursive: true });
cpSync(shotsSrc, shotsOut, { recursive: true });

function listDir(root) {
  const out = [];
  for (const entry of readdirSync(root).sort()) {
    const full = join(root, entry);
    const rel = relative(root, full);
    if (statSync(full).isDirectory()) {
      for (const file of listDir(full)) out.push(`${rel}/${file}`);
    } else {
      out.push(rel);
    }
  }
  return out;
}

function pickGameShots(root, max) {
  const files = listDir(root).filter((f) => f.endsWith('.png')).sort();
  if (files.length <= max) return files;
  const step = (files.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => files[Math.round(i * step)]);
}

const gameFiles = listDir(gameOut).sort();
const shotFiles = pickGameShots(shotsOut, 4).sort();

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
  game: gameFiles,
  screenshots: shotFiles,
});

writeFileSync(join(outputDir, 'dossier.json'), JSON.stringify(dossier, null, 2) + '\n');
