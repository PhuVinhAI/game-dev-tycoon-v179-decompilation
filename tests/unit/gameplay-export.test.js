import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { repoRoot } from '../helpers/game-runtime.js';

describe('Gói Markdown để phân tích gameplay', () => {
  it('xuất hai tệp độc lập với mã thật và giữ công thức nằm trong giao diện', () => {
    const output = mkdtempSync(join(tmpdir(), 'tycoon-gameplay-export-'));
    const codeName = 'GAMEPLAY_CODE.md';
    const analysisRequestName = 'YEU_CAU_PHAN_TICH_GAMEPLAY.md';
    const read = (name) => readFileSync(join(output, name), 'utf8');

    try {
      execFileSync(process.execPath, [join(repoRoot, 'tools/export-gameplay.mjs'), '--out', output], { cwd: output });
      expect(readdirSync(output).sort()).toEqual([codeName, analysisRequestName]);
      const code = read(codeName);
      const analysisRequest = read(analysisRequestName);
      const domainModules = readdirSync(join(repoRoot, 'src/domain'), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && /\.(js|json)$/.test(entry.name));

      expect(domainModules.length).toBeGreaterThan(0);
      for (const entry of domainModules) {
        const source = readFileSync(join(entry.parentPath, entry.name), 'utf8').replace(/^\uFEFF/, '')
          .replace(/\r\n/g, '\n').trimEnd();
        expect(code.includes(source), entry.name).toBe(true);
      }
      expect(code).toContain('UI._confirmReleasePlanning = function');
      expect(code).toContain('const pointWeight = pointContainer.weight;');
      expect(code).toContain('proto._doWork = function');
      expect(code).toContain('xpGain = (80 + 32 * rng.random()) * xpMultiplier');
      expect(code.includes('Sales.updateConsoleSatisfaction = function (consolePlatform, elapsedMs)')).toBe(true);
      expect(code.includes('runtimeGlobals.Sales.updateConsoleSatisfaction(maintenanceCard.console, delta)')).toBe(true);
      expect(code).toContain('GameManager.startContract(selectedContract);');
      expect(code).toContain('General.notificationShown(notification, optionIndex);');
      expect(code).toContain('DataStore.setScore(company.uid, company.name, finalScoreValue);');
      expect(code).toContain('id="gameLengthSelection"');
      expect(code).not.toMatch(/^### (?:animation-sprite-sheets|resources-transform|CheatMod|main\.js)/m);
      expect(code).not.toContain('<details>');
      expect(analysisRequest).toContain('# Yêu cầu phân tích gameplay');
      expect(analysisRequest).toContain('## Cân bằng và chiều sâu quyết định');
      expect(analysisRequest).not.toMatch(/hướng dẫn đọc|cách đọc|cụm mã để đối chiếu/i);
      expect(analysisRequest).toContain(code.match(/Bản xuất [a-f0-9]{12}/)[0]);
      expect(analysisRequest).not.toContain(repoRoot);
    } finally {
      rmSync(output, { recursive: true, force: true });
    }
  });
});
