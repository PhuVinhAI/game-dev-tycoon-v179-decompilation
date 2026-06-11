/**
 * Build pipeline — outputs ../compressed/codeNw.js
 *
 * Modes:
 *   split (default when remainder.js exists) — concat core modules + remainder
 *   passthrough — copy codeNw.source.js verbatim
 */
import * as esbuild from 'esbuild';
import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outFile = join(root, 'compressed', 'codeNw.js');
const monolithSource = join(__dirname, 'src', '_monolith', 'codeNw.source.js');

const SPLIT_PARTS = [
  'src/core/00-header.js',
  'src/core/01-game-flags.js',
  'src/core/02-polyfills.js',
  'src/core/03-logger.js',
  'src/core/04-platform-shim.js',
  'src/core/05-error-reporting.js',
  'src/core/06-localization.js',
  'src/core/07-game-manager.js',
  'src/core/08-steam.js',
  'src/core/09-data-store.js',
  'src/core/10-language-mgr.js',
  'src/core/11-resource-keys.js',
  'src/core/12-custom-alert.js',
  'src/core/13-splash-startup.js',
  'src/core/14-sound.js',
  'src/core/15-canvas-manager.js',
  'src/core/16-resource-manager.js',
  'src/models/17-booth.js',
  'src/models/18-company.js',
  'src/models/19-game.js',
  'src/models/20-game-state.js',
  'src/models/21-game-genre.js',
  'src/models/22-genre.js',
  'src/gameplay/23-game-trends.js',
  'src/gameplay/24-notification.js',
  'src/gameplay/25-save-game-data.js',
  'src/gameplay/26-media.js',
  'src/gameplay/27-platforms.js',
  'src/gameplay/28-topics.js',
  'src/gameplay/29-reviews.js',
  'src/gameplay/30-sales.js',
  'src/gameplay/31-sales-events.js',
  'src/gameplay/32-decision-notifications.js',
  'src/gameplay/33-project-contracts.js',
  'src/gameplay/34-flipping-counter.js',
  'src/gameplay/35-knowledge.js',
  'src/gameplay/36-company-names.js',
  'src/gameplay/37-settings-gameplay.js',
  'src/_monolith/remainder.js',
];

const args = new Set(process.argv.slice(2));
const forcePassthrough = args.has('--passthrough');
const isProd = args.has('--prod');

function splitBuildAvailable() {
  return SPLIT_PARTS.every((p) => existsSync(join(__dirname, p)));
}

function buildConcat() {
  mkdirSync(dirname(outFile), { recursive: true });
  const chunks = SPLIT_PARTS.map((p) => readFileSync(join(__dirname, p), 'utf8'));
  const combined = chunks.join('\n');
  writeFileSync(outFile, combined, 'utf8');
  console.log('[split concat]');
  SPLIT_PARTS.forEach((p) => console.log(`  + ${p}`));
  console.log(`         → ${outFile} (${combined.length} bytes)`);
  return combined;
}

async function minifyOutput(source) {
  const result = await esbuild.transform(source, {
    minify: true,
    target: 'chrome58',
    legalComments: 'inline',
  });
  writeFileSync(outFile, result.code, 'utf8');
  console.log(`[minify] → ${outFile} (${result.code.length} bytes)`);
}

function passthroughCopy() {
  mkdirSync(dirname(outFile), { recursive: true });
  const source = readFileSync(monolithSource, 'utf8');
  writeFileSync(outFile, source, 'utf8');
  console.log(`[passthrough] ${monolithSource}`);
  console.log(`         → ${outFile} (${source.length} bytes)`);
}

function deployDevMods() {
  const script = join(__dirname, 'tools', 'deploy-dev-mods.mjs');
  const result = spawnSync(process.execPath, [script], {
    cwd: __dirname,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    throw new Error('deploy-dev-mods failed');
  }
}

async function main() {
  if (!forcePassthrough && splitBuildAvailable()) {
    const combined = buildConcat();
    if (isProd) {
      await minifyOutput(combined);
    }
  } else {
    if (!forcePassthrough && !splitBuildAvailable()) {
      console.warn('[warn] Split parts missing — falling back to passthrough.');
      console.warn('       Run: node tools/extract-remainder.mjs');
    }
    passthroughCopy();
  }

  if (!args.has('--no-deploy')) {
    deployDevMods();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
