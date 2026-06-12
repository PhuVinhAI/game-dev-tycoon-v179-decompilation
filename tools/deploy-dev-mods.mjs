/**
 * Copy dev-mods/* → game/mods/<id>/
 * Run automatically after each build.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = join(__dirname, '..');
const devModsDir = join(coreRoot, 'dev-mods');
const gameModsDir = join(coreRoot, 'game', 'mods');

if (!existsSync(devModsDir)) {
  console.log('[deploy-dev-mods] no dev-mods folder — skip');
  process.exit(0);
}

const entries = readdirSync(devModsDir).filter((name) => {
  const p = join(devModsDir, name);
  return statSync(p).isDirectory() && name !== 'node_modules';
});

if (entries.length === 0) {
  console.log('[deploy-dev-mods] no mods to deploy');
  process.exit(0);
}

mkdirSync(gameModsDir, { recursive: true });

for (const id of entries) {
  const src = join(devModsDir, id);
  const dest = join(gameModsDir, id);
  if (existsSync(dest)) {
    rmSync(dest, { recursive: true, force: true });
  }
  cpSync(src, dest, { recursive: true });
  console.log(`[deploy-dev-mods] ${src} → ${dest}`);
}
