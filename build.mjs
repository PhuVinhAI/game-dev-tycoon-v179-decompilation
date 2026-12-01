/** Đóng gói core và TAG theo runtime của từng nền tảng. */
import * as esbuild from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { renderLanguageBundle } from './tools/build-i18n.mjs';

const scriptFile = fileURLToPath(import.meta.url);
const repoRoot = dirname(scriptFile);
const androidConfig = JSON.parse(readFileSync(join(repoRoot, 'capacitor.config.json'), 'utf8'));
const targets = {
  desktop: 'chrome158',
  web: 'chrome158',
  android: `chrome${androidConfig.android.minWebViewVersion}`,
};

export async function compileRuntime(platform, { production = false } = {}) {
  if (!Object.hasOwn(targets, platform)) throw new Error(`Đích build không hợp lệ: ${platform}`);
  const target = targets[platform];
  const parts = JSON.parse(readFileSync(join(repoRoot, 'build', 'parts.json'), 'utf8'));
  if (!Array.isArray(parts) || !parts.length) throw new Error('Thiếu module core trong build/parts.json.');
  const entry = parts.map((file) => `import ${JSON.stringify('./' + file)};`).join('\n');

  const options = {
    absWorkingDir: repoRoot,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target,
    charset: 'utf8',
    keepNames: true,
    legalComments: 'inline',
    write: false,
    minify: production,
    banner: { js: `/* Đích runtime: ${platform} (${target}) */` },
  };
  const [core, tag] = await Promise.all([
    esbuild.build({
      ...options,
      stdin: { contents: entry, resolveDir: repoRoot, sourcefile: 'game-runtime-entry.js' },
      external: ['fs', 'path', 'nw.gui'],
    }),
    esbuild.build({ ...options, entryPoints: ['src/presentation/tag/index.js'] }),
  ]);
  return {
    'compressed/codeNw.js': core.outputFiles[0].contents,
    'compressed/tagUi.js': tag.outputFiles[0].contents,
    'i18n/languages.js': renderLanguageBundle(),
  };
}

export function writeRuntime(files, destination) {
  for (const [file, content] of Object.entries(files)) {
    const output = join(destination, file);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, content, 'utf8');
    console.log(`Đã build ${output}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === scriptFile) {
  const { values } = parseArgs({ options: { prod: { type: 'boolean' } } });
  const files = await compileRuntime('desktop', { production: values.prod });
  writeRuntime(files, join(repoRoot, 'game'));
}
