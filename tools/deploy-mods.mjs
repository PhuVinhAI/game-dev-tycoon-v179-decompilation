/**
 * Copy workspace mod từ mods-src/* sang ../mods/* của game.
 *
 * Cách dùng:
 *   npm run mods:deploy
 *   npm run mods:deploy -- gdtx-runtime another-mod
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const gameRoot = resolve(repoRoot, '..');
const srcRoot = resolve(repoRoot, 'mods-src');
const destRoot = resolve(gameRoot, 'mods');
const requestedIds = process.argv.slice(2);

function isSafeChild(parent, child) {
  const rel = relative(parent, child);
  return rel && !rel.startsWith('..') && !isAbsolute(rel);
}

function fail(message) {
  console.error(`[mods:deploy] ${message}`);
  process.exit(1);
}

if (!existsSync(srcRoot)) {
  fail(`missing source folder: ${srcRoot}`);
}

mkdirSync(destRoot, { recursive: true });

const ids = readdirSync(srcRoot).filter((name) => {
  const fullPath = join(srcRoot, name);
  return statSync(fullPath).isDirectory() && name !== 'node_modules' && !name.startsWith('.');
});

const selected = requestedIds.length ? requestedIds : ids;

if (!selected.length) {
  fail(`no mod folders found in ${srcRoot}`);
}

for (const id of selected) {
  if (basename(id) !== id || id.includes('/') || id.includes('\\')) {
    fail(`invalid mod id/path: ${id}`);
  }

  const src = resolve(srcRoot, id);
  if (!existsSync(src) || !statSync(src).isDirectory()) {
    fail(`mod folder not found: ${src}`);
  }

  const packageJson = join(src, 'package.json');
  if (!existsSync(packageJson)) {
    fail(`mod is missing package.json: ${src}`);
  }

  const dest = resolve(destRoot, id);
  if (!isSafeChild(destRoot, dest)) {
    fail(`refusing to deploy outside game mods folder: ${dest}`);
  }

  if (existsSync(dest)) {
    rmSync(dest, { recursive: true, force: true });
  }

  cpSync(src, dest, {
    recursive: true,
    filter: (source) => {
      const parts = source.split(sep);
      return !parts.includes('node_modules') && !parts.includes('.git');
    },
  });

  console.log(`[mods:deploy] ${src} -> ${dest}`);
}
