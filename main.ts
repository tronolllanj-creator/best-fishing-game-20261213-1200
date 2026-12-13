import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output'; // the grader mounts /output; local runs override it

const rootDir = dirname(fileURLToPath(import.meta.url)); // the grader's cwd is /, never the repo
const gameSrc = join(rootDir, 'game');
const shotsSrc = join(rootDir, 'screenshots');
const gameOut = join(outputDir, 'game');
const shotsOut = join(outputDir, 'screenshots');

mkdirSync(outputDir, { recursive: true });
cpSync(gameSrc, gameOut, { recursive: true });
cpSync(shotsSrc, shotsOut, { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
