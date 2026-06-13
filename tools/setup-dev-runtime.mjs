/**
 * Copy NW.js runtime next to the in-repo game payload.
 *
 * Ưu tiên package npm `nw` (node_modules/nw/nwjs-v*). Fallback: thư mục cài game cha
 * qua biến môi trường GDT_RUNTIME_ROOT.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'fs';
import { basename, dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = resolve(__dirname, '..');
const gameRoot = join(coreRoot, 'game');
const manifest = JSON.parse(readFileSync(join(coreRoot, 'build/nw-runtime.manifest.json'), 'utf8'));
const defaultRuntimeRoot = resolve(coreRoot, '..');
const fallbackRuntimeRoot = resolve(process.env[manifest.fallbackEnvVar] || defaultRuntimeRoot);
const npmPackageRoot = join(coreRoot, 'node_modules', manifest.npmPackage);
const skipNames = new Set(manifest.skipNames || []);

function findNpmNwjsRoot() {
  if (!existsSync(npmPackageRoot)) return null;
  const nwjsDir = readdirSync(npmPackageRoot).find((entry) => entry.startsWith(manifest.sourceDirPattern));
  return nwjsDir ? join(npmPackageRoot, nwjsDir) : null;
}

function shouldSkip(name) {
  return skipNames.has(name) || name.endsWith('.zip');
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

function resolveRuntimeRoot() {
  const npmRoot = findNpmNwjsRoot();
  if (npmRoot) {
    console.log(`[setup-dev-runtime] using npm package at ${npmRoot}`);
    return npmRoot;
  }
  console.log(`[setup-dev-runtime] npm runtime missing, fallback ${fallbackRuntimeRoot}`);
  return fallbackRuntimeRoot;
}

function assertExecutablePresent(sourceRoot) {
  const executableName = manifest.executables[process.platform] || manifest.executables.linux;
  const executablePath = join(sourceRoot, executableName);
  if (!existsSync(executablePath)) {
    throw new Error(`Missing runtime executable: ${executablePath}`);
  }
}

if (!existsSync(gameRoot)) {
  throw new Error(`Missing game payload: ${gameRoot}`);
}

const runtimeRoot = resolveRuntimeRoot();
assertExecutablePresent(runtimeRoot);
copyRuntimeEntry(runtimeRoot);

for (const dirName of ['temp']) {
  const dir = join(gameRoot, dirName);
  mkdirSync(dir, { recursive: true });
  console.log(`[setup-dev-runtime] ensured ${basename(dir)}/`);
}

console.log(`[setup-dev-runtime] NW ${manifest.nwVersion} ready in ${gameRoot}`);
