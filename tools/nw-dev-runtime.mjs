import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { get, findpath } from 'nw';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const coreRoot = resolve(__dirname, '..');

export function loadNwManifest() {
  return JSON.parse(readFileSync(join(coreRoot, 'build/nw-runtime.manifest.json'), 'utf8'));
}

export function getNwPackageRoot(manifest) {
  return join(coreRoot, 'node_modules', manifest.npmPackage || 'nw');
}

export function getExecutableName(manifest) {
  return manifest.executables[process.platform] || manifest.executables.linux;
}

export function findSdkRoot(manifest = loadNwManifest()) {
  const npmRoot = getNwPackageRoot(manifest);
  if (!existsSync(npmRoot)) return null;

  const match = readdirSync(npmRoot).find((entry) => {
    if (!entry.startsWith(manifest.sdkDirPattern || 'nwjs-sdk-v') || entry.endsWith('.zip')) return false;
    return statSync(join(npmRoot, entry)).isDirectory();
  });

  if (!match) return null;

  const sdkRoot = join(npmRoot, match);
  const executable = join(sdkRoot, getExecutableName(manifest));
  return existsSync(executable) ? sdkRoot : null;
}

function getSdkArchivePath(manifest) {
  const platform = getHostPlatform();
  const arch = getHostArch();
  const ext = platform === 'linux' ? 'tar.gz' : 'zip';
  return join(
    getNwPackageRoot(manifest),
    `nwjs-sdk-v${manifest.nwVersion}-${platform}-${arch}.${ext}`,
  );
}

function clearBrokenSdkCache(manifest) {
  const npmRoot = getNwPackageRoot(manifest);
  const archive = getSdkArchivePath(manifest);
  if (existsSync(archive)) {
    rmSync(archive, { force: true });
  }

  for (const entry of readdirSync(npmRoot)) {
    if (!entry.startsWith(manifest.sdkDirPattern || 'nwjs-sdk-v') || entry.endsWith('.zip')) continue;
    const dir = join(npmRoot, entry);
    if (statSync(dir).isDirectory() && !existsSync(join(dir, getExecutableName(manifest)))) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}

function getHostPlatform() {
  if (process.platform === 'win32') return 'win';
  if (process.platform === 'darwin') return 'osx';
  return 'linux';
}

function getHostArch() {
  if (process.arch === 'arm64') return 'arm64';
  if (process.arch === 'ia32') return 'ia32';
  return 'x64';
}

export async function ensureNwSdk(manifest = loadNwManifest()) {
  const sdkRoot = findSdkRoot(manifest);
  if (sdkRoot) return sdkRoot;

  console.log('[nw-dev-runtime] đang chuẩn bị NW.js SDK (cần cho DevTools)...');
  const getOptions = {
    version: manifest.nwVersion,
    flavor: 'sdk',
    platform: getHostPlatform(),
    arch: getHostArch(),
    cacheDir: getNwPackageRoot(manifest),
    cache: true,
    ffmpeg: false,
    nativeAddon: false,
    shaSum: true,
    manifestUrl: 'https://nwjs.io/versions.json',
    downloadUrl: 'https://dl.nwjs.io',
  };

  try {
    await get(getOptions);
  } catch (error) {
    console.log(`[nw-dev-runtime] tải/giải nén SDK thất bại (${error.message}), thử lại...`);
    clearBrokenSdkCache(manifest);
    await get({ ...getOptions, cache: false });
  }

  const ready = findSdkRoot(manifest);
  if (!ready) {
    throw new Error('NW.js SDK chưa sẵn sàng. Đóng mọi tiến trình nw.exe rồi chạy lại npm run dev:game.');
  }

  return ready;
}

export async function getSdkExecutable(manifest = loadNwManifest()) {
  await ensureNwSdk(manifest);
  return findpath('nwjs', {
    version: manifest.nwVersion,
    flavor: 'sdk',
    platform: getHostPlatform(),
    arch: getHostArch(),
    cacheDir: getNwPackageRoot(manifest),
  });
}

export function getNwCliPath() {
  return join(coreRoot, 'node_modules', '.bin', process.platform === 'win32' ? 'nw.cmd' : 'nw');
}
