/** Ghép các module core thành script đồng bộ cho HTML entry của game. */
import * as esbuild from 'esbuild';
import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const devGameRoot = join(__dirname, 'game');
const outFile = join(devGameRoot, 'compressed', 'codeNw.js');
const partsFile = join(__dirname, 'build', 'parts.json');

const SPLIT_PARTS = existsSync(partsFile)
  ? JSON.parse(readFileSync(partsFile, 'utf8'))
  : [];

const args = new Set(process.argv.slice(2));
const isProd = args.has('--prod');

function splitBuildAvailable() {
  return SPLIT_PARTS.length > 0 && SPLIT_PARTS.every((p) => existsSync(join(__dirname, p)));
}

async function buildRuntime() {
  const entry = SPLIT_PARTS.map((file) => `import ${JSON.stringify('./' + file)};`).join('\n');
  const result = await esbuild.build({
    stdin: { contents: entry, resolveDir: __dirname, sourcefile: 'game-runtime-entry.js' },
    bundle: true,
    format: 'iife',
    platform: 'browser',
    external: ['fs', 'path', 'nw.gui'],
    target: 'chrome58',
    charset: 'utf8',
    keepNames: true,
    legalComments: 'inline',
    write: false,
    minify: isProd,
  });
  const output = result.outputFiles[0];
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, output.contents);
  console.log(`Đã build ${SPLIT_PARTS.length} module → ${outFile} (${output.contents.length} byte)`);
}

function buildI18n() {
  const script = join(__dirname, 'tools', 'build-i18n.mjs');
  const result = spawnSync(process.execPath, [script], {
    cwd: __dirname,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    throw new Error('build-i18n failed');
  }
}

async function main() {
  buildI18n();

  if (!splitBuildAvailable()) {
    throw new Error('build/parts.json is missing, empty, or references missing src files.');
  }

  await buildRuntime();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
