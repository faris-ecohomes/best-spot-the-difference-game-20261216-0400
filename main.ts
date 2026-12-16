// TIDEWRIGHT hand-in program.
//
// The game is finished, checked-in static files. This program only copies
// game/ and screenshots/ from this repository into the output directory and
// writes dossier.json from them with the kit's buildDossier. It reads no
// network, writes nothing outside the output directory, and produces
// byte-identical output on every run, so the grader's sandbox re-run (a
// read-only repository, no network, 512 MB, 60 s) is a formality.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), {
  recursive: true,
});

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`TIDEWRIGHT handed in: game/, screenshots/ and dossier.json in ${outputDir}`);
