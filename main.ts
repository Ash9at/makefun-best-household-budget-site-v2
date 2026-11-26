// make.fun フロントエンド部門への提出物を作る入口。
// リポジトリ直下の app/ と screenshots/ を出力先へ集め、
// 審査用の dossier.json を vendor の buildDossier で生成する。
// 使い方: MAKEFUN_OUTPUT_DIR=out node main.ts
// （MAKEFUN_OUTPUT_DIR を指定しなければ /output を使う）

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// 審査側の gate.json と同じ上限値。決め打ちで、変えてはならない。
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

const FALLBACK_OUTPUT_DIR = '/output';

function collectEntry(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const targetDir = process.env.MAKEFUN_OUTPUT_DIR || FALLBACK_OUTPUT_DIR;

  mkdirSync(targetDir, { recursive: true });

  cpSync(join(repoRoot, 'app'), join(targetDir, 'app'), { recursive: true });

  const shotsDir = join(repoRoot, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(targetDir, 'screenshots'), { recursive: true });
  }

  const dossierBytes = buildDossier(targetDir, DOSSIER_LIMITS);
  const dossierPath = join(targetDir, 'dossier.json');
  writeFileSync(dossierPath, dossierBytes);
  console.log(`dossier.json: ${dossierBytes.length} bytes -> ${dossierPath}`);
}

collectEntry();
