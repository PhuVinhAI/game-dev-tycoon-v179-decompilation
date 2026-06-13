/**
 * Copy NW.js SDK runtime next to the in-repo game payload.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { basename, dirname, join } from 'path';
import {
  coreRoot,
  ensureNwSdk,
  getExecutableName,
  loadNwManifest,
} from './nw-dev-runtime.mjs';

const gameRoot = join(coreRoot, 'game');
const manifest = loadNwManifest();
const skipNames = new Set(manifest.skipNames || []);
const devOnlyNames = new Set(['chromedriver.exe', 'nwjc.exe']);

function shouldSkip(name) {
  return skipNames.has(name) || devOnlyNames.has(name) || name.endsWith('.zip');
}

function copyRuntimeEntry(sourceRoot, relativePath = '') {
  const sourceDir = join(sourceRoot, relativePath);
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    if (shouldSkip(entry.name)) continue;

    const relativeEntry = relativePath ? join(relativePath, entry.name) : entry.name;
    const source = join(sourceRoot, relativeEntry);
    const target = join(gameRoot, relativeEntry);

    if (entry.isDirectory()) {
      if (relativePath === '' && entry.name === 'locales' && !manifest.copyLocales) continue;
      mkdirSync(target, { recursive: true });
      copyRuntimeEntry(sourceRoot, relativeEntry);
      continue;
    }

    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
    console.log(`[setup-dev-runtime] ${source} -> ${target}`);
  }
}

if (!existsSync(gameRoot)) {
  throw new Error(`Missing game payload: ${gameRoot}`);
}

const runtimeRoot = await ensureNwSdk(manifest);
const executableName = getExecutableName(manifest);
if (!existsSync(join(runtimeRoot, executableName))) {
  throw new Error(`Missing runtime executable: ${join(runtimeRoot, executableName)}`);
}

console.log(`[setup-dev-runtime] using NW.js SDK at ${runtimeRoot}`);
copyRuntimeEntry(runtimeRoot);

for (const dirName of ['temp']) {
  const dir = join(gameRoot, dirName);
  mkdirSync(dir, { recursive: true });
  console.log(`[setup-dev-runtime] ensured ${basename(dir)}/`);
}

console.log(`[setup-dev-runtime] NW ${manifest.nwVersion} SDK ready in ${gameRoot}`);
