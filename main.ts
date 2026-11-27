// Turkey Run: Great Thanksgiving Escape — the hand-in program.
//
// This file is the entry's entrypoint (Node 22, standard library only). It
// takes the repository's game/ and screenshots/ and hands them to the
// grader: it copies both folders into /output and writes /output/dossier.json
// with buildDossier from the kit's vendored library, which is the summary
// the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output, so `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` checks
// the same thing locally. The program runs twice and both runs must write
// the same bytes, so it writes nothing else and keeps no state.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, from the kit's RULES.txt: the dossier text is
// capped at 160 KiB, at most 4 screenshots of at most 256 KiB each, game/
// at most 993 files and 48 MiB with paths under 1000 bytes. buildDossier
// refuses anything over them, which is the same refusal the gate gives.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  throw new Error(`turkey-run main.ts: ${message}`);
}

function checkTreePresent(dir: string, label: string): void {
  if (!existsSync(dir)) fail(`${label} is missing at ${dir}`);
  if (!statSync(dir).isDirectory()) fail(`${label} at ${dir} is not a directory`);
  if (readdirSync(dir).length === 0) fail(`${label} at ${dir} is empty`);
}

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
checkTreePresent(gameDir, 'game/');
checkTreePresent(shotsDir, 'screenshots/');
if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');

mkdirSync(outputDir, { recursive: true });
cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

const shotCount = readdirSync(join(outputDir, 'screenshots')).filter((name) => !name.startsWith('.')).length;
console.log(`turkey-run: handed in game/ + ${shotCount} screenshots, dossier ${dossier.length} bytes`);
