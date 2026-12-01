// Nova Drift — make.fun entry program (Node 22, stdlib only).
// Copies game/ and screenshots/ into the output dir and writes dossier.json
// with buildDossier from the vendored library.
import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function main() {
  mkdirSync(outputDir, { recursive: true });

  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/ directory is missing from the repository');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/ directory is missing from the repository');

  cpSync(gameSrc, join(outputDir, 'game'), { recursive: true });
  cpSync(shotsSrc, join(outputDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier, 'utf8');
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
