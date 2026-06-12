import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const gameRoot = resolve(__dirname, '..', 'game');
const codeBundle = join(gameRoot, 'compressed', 'codeNw.js');
const fallbackSource = join(__dirname, '..', 'src', '_monolith', 'codeNw.source.js');

const paths = new Set();
const skipped = [];
const source = readFileSync(existsSync(codeBundle) ? codeBundle : fallbackSource, 'utf8');

const re = /["'](\.\/(?:images|audio|animations|fonts|css)[^"']+)["']/g;
let m;
while ((m = re.exec(source)) !== null) {
  for (const path of expandPathLiteral(m[1])) {
    if (path) {
      paths.add(path.replace(/\\/g, '/'));
    }
  }
}

const missing = [];
const found = [];

for (const p of [...paths].sort()) {
  if (shouldSkipUnavailableBranch(p)) {
    skipped.push(p);
    continue;
  }

  const full = join(gameRoot, p.replace(/^\.\//, ''));
  if (existsSync(full)) {
    found.push(p);
  } else {
    missing.push(p);
  }
}

console.log(`Asset paths referenced: ${paths.size}`);
console.log(`Found on disk: ${found.length}`);
console.log(`Skipped unavailable low-res branch: ${skipped.length}`);
console.log(`Missing: ${missing.length}`);

if (missing.length > 0 && missing.length <= 30) {
  console.log('\nMissing paths:');
  missing.forEach((p) => console.log(`  - ${p}`));
} else if (missing.length > 30) {
  console.log('\nFirst 20 missing:');
  missing.slice(0, 20).forEach((p) => console.log(`  - ${p}`));
}

process.exit(missing.length > 0 ? 1 : 0);

function isLowResAsset(path) {
  return path.startsWith('./images1366/') || path.startsWith('./animations1366/');
}

function expandPathLiteral(value) {
  const normalized = value.replace(/\\/g, '/');
  if (/\s+\.\//.test(normalized)) {
    return normalized.split(/\s+/).filter(Boolean);
  }
  return [normalized];
}

function shouldSkipUnavailableBranch(path) {
  if (path.includes('{') || path.includes('}')) return true;
  if (path.startsWith('./audio/arm') && !existsSync(join(gameRoot, 'audio', 'arm'))) return true;
  return isLowResAsset(path) &&
    !existsSync(join(gameRoot, 'images1366')) &&
    !existsSync(join(gameRoot, 'animations1366'));
}
