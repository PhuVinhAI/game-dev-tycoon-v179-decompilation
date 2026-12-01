import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'acorn';
import { full } from 'acorn-walk';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const mainName = 'GAMEPLAY_CODE.md';
const analysisRequestName = 'YEU_CAU_PHAN_TICH_GAMEPLAY.md';

const groups = [
  ['Vòng chơi và điều phối', [
    'src/boot/game-flags.js', 'src/boot/polyfills.js', 'src/core/state-machine.js',
    'src/core/game-manager.js', 'src/core/game-manager-contracts.js', 'src/core/game-manager-labs.js',
    'src/core/settings-gameplay.js', 'src/framework/feature-registry.js', 'src/runtime/compatibility.js',
  ]],
  ['Công ty, dự án và nhân sự', ['src/domain/models/']],
  ['Nền tảng, chủ đề, nghiên cứu, đào tạo và sự kiện', ['src/domain/content/']],
  ['Công thức, kinh tế và tiến trình', ['src/domain/simulation/']],
  ['Máy trạm và hiệu suất công việc', ['src/domain/workstation/']],
  ['Trạng thái, bản lưu và chuyển đổi dữ liệu', ['src/persistence/']],
];

// Các điểm xử lý luật hoặc lựa chọn của người chơi nằm lẫn trong mã trình bày.
const selections = {
  'game/js/TechTycoon.js': ['TechTycoon.eventKeys', 'TechTycoon.on', 'TechTycoon.off', 'TechTycoon.fire'],
  'src/presentation/ui/init.js': ['UI.createDefaultUISettings', 'UI.salesContainerClick', 'UI.containerClick'],
  'src/presentation/ui/shell/new-game-load-save.js': ['UI.closeNewGameView', 'UI.showUseKnowledgeFromPrevGameDialog'],
  'src/presentation/ui/shell/game-end.js': [
    'getScoreRows',
    ['Cộng các thành phần điểm cuối ván', '\n    canvas = getScoreRows(company);', '\n    animationCompleted = false;'],
    ['Lưu điểm và trao thành tích cuối ván', '\n    company.flags.finalScore = finalScoreValue;', '\n  }),\n  (clearScoreAnimationState'],
  ],
  'src/presentation/ui/develop/game-definition.js': [
    'UI._showGameDefinition', 'UI._updateGameDefinitionCost', 'UI._updateGameDefinitionNextButtonEnabled',
    'UI._getSelectedFeatures', 'UI._getGameFeatureCosts', 'UI._saveSelectedGameFeatureSettings',
    'getGameSizeBaseCost', 'getGameSizeFromButton', 'applyConceptFlags', 'UI.closeGameDefinition',
  ],
  'src/presentation/ui/develop/pickers.js': [
    'UI._selectTopic', 'setGamePlatform', 'UI._updatePickPlatformButtonStates', 'UI._selectPlatform',
    'UI.buyPlatform', 'UI._selectGenre',
  ],
  'src/presentation/ui/develop/features.js': [
    'UI.getDevStageSliderValues', 'assignResponsibility', 'updateWorkloads', 'updateCategoryEfficiency',
    'UI._getSelectedFeaturePercentages', 'UI._getSelectedSliderValues', 'findInvalidStaffLabels',
    'UI.featuresSelectedClick',
  ],
  'src/presentation/tag/gamedevelopment.js': ['patch:UI.featuresSelectedClick'],
  'src/presentation/ui/develop/create-engine.js': ['UI.createEngineClick'],
  'src/presentation/ui/develop/release-game.js': [
    'UI._showReleaseGame', 'applyXpGains', 'UI.trashGameClick',
    ['Nguồn ngẫu nhiên khi tính XP', '\n  ((totalDelay = 0),', '\n    (techRecord ='],
    ['Thưởng XP cho chủ đề, tổ hợp và quản lý', '  tmpR = [];\n  game.flags.isNewTopic', '  // Hiện từng bonus'],
    ['XP, tăng lương và mốc đào tạo', '  tmpP = General.getGameSizeDurationFactor(game.gameSize);', '  // Cỡ chữ chung'],
    ['Áp dụng XP trước khi lên lịch', '\n        game.flags.releasePlanningReady ||', '\n        if (0 < salaryRaises.length)'],
  ],
  'src/presentation/ui/develop/release-planning-dialog.js': [
    'UI._collectReleasePlanFromDialog', 'UI._confirmReleasePlanning',
  ],
  'src/presentation/ui/company/staff.js': [
    'applicantTests', 'UI.isStaffSearchInProgress', 'confirmStaffSearch', 'recalcSearchCost',
    'UI._generateJobApplicants', 'UI._hireStaff', 'confirmWorkstationPurchase',
    'confirmWorkstationChassisChange', 'confirmWorkstationUpgrade', 'confirmWorkstationQuickUpgrade',
  ],
  'src/presentation/ui/company/research-training.js': ['enableStartButton', 'startClick'],
  'src/presentation/ui/company/boost-ui.js': ['rebuildBoostButtons'],
  'src/presentation/tag/contracts.js': [
    ['Khóa hợp đồng theo chủ đề đã mở', '\n          if (contract.topic) {\n            const topic =', '\n\n          if (contract.genre) {'],
    ['Mở hợp đồng bằng giấy phép nền tảng', '\n              const hasLicense =', '\n              platformsElement.append('],
    ['Xác nhận nhận hợp đồng', '\n    contractWindow.find(".okButton").clickExclOnce(', '\n  });\n}'],
  ],
  'src/presentation/ui/feedback/notifications-dialog.js': ['UI._showNotification', 'onButtonClick'],
  'src/presentation/ui/feedback/sidebar-notifications.js': [
    'UI.sideBarNotificationLifeTimeInSeconds', 'UI._scheduleDismissAnimation', 'UI.showNotificationViaSidebar',
    ['Áp dụng tác động khi thông báo hết hạn', '\n  timeline.addCallback(function () {\n    -1 != GameManager.company.sidebarNotifications.indexOf(notification)', '\n  GameManager.addGsapAnimationToGameTime(timeline);'],
    ['Áp dụng tác động khi bỏ qua thông báo', '\n  item.contextMenuExclOnce(function () {', '\n  let previewText = notification.text;'],
  ],
  'src/presentation/ui/company/marketing.js': ['UI.showMarketingList'],
  'src/presentation/ui/company/conference.js': ['finishGameConferenceAnimation'],
  'src/presentation/tag/convention.js': [['Xác nhận mua gian hàng', '    $("#conferenceBoothPicker .okButton").clickExcl(', '\n    tagMod.setupSingleContainerListDisplay(']],
  'src/presentation/ui/develop/develop-console.js': ['UI.showDevelopConsoleMenu', 'getFeaturesCost', 'updateCostLabel'],
  'src/presentation/tag/hardware.js': ['patch:GameManager.finishCustomConsole'],
  'src/presentation/ui/develop/generic-project.js': ['UI.showGenericProjectWindow'],
  'src/presentation/visuals/visuals-manager.js': ['visuals.refreshLabCrew', 'createSellWorkstationButton'],
  'src/presentation/visuals/project-worker-visual.js': ['proto.save', 'proto.load', 'proto.tick', 'proto._doWork'],
  'src/presentation/tag/hud.js': [
    'startGameReport', 'updateConsoleSatisfaction',
    ['Áp dụng điểm phát triển, lỗi và nghiên cứu', '\n          if (capturedGameId == GameManager.gameId) {\n            const pointWeight', '\n        })'],
    ['Trừ lỗi và hoàn tất điểm đang xử lý', '\n          if (capturedGameId == GameManager.gameId) {\n            GameManager.decreaseBugs(1);', '\n        })'],
  ],
};

const defaultOutput = join(dirname(root), 'tech-industry-tycoon-gameplay-ai');
const { values } = parseArgs({ options: { out: { type: 'string' }, help: { type: 'boolean' } } });

function readSource(path) {
  return readFileSync(join(root, path), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function sourceFiles(path) {
  if (!path.endsWith('/')) return [path];
  return readdirSync(join(root, path), { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.(js|json)$/.test(entry.name))
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .sort();
}

function symbolName(node, source) {
  if (node.type === 'FunctionDeclaration') return node.id?.name;
  if (node.type === 'VariableDeclarator' && node.init) return node.id.name;
  if (node.type === 'AssignmentExpression' && node.operator === '=') return source.slice(node.left.start, node.left.end);
  if (node.type === 'CallExpression' && source.slice(node.callee.start, node.callee.end) === 'tagMod.patch') {
    const [target, name] = node.arguments;
    if (target && typeof name?.value === 'string') return `patch:${source.slice(target.start, target.end)}.${name.value}`;
  }
}

function extractBlocks(path, selectors) {
  const source = readSource(path);
  const ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
  const symbols = new Set(selectors.filter((entry) => typeof entry === 'string'));
  const blocks = [];
  full(ast, (node) => {
    const name = symbolName(node, source);
    if (symbols.has(name)) blocks.push({ name, start: node.start, end: node.end });
  });
  for (const selector of selectors) {
    if (typeof selector === 'string') {
      if (!blocks.some(({ name }) => name === selector)) throw new Error(`Không tìm thấy ${selector} trong ${path}.`);
    } else {
      const [name, from, to] = selector;
      const start = source.indexOf(from);
      const end = source.indexOf(to, start + from.length);
      if (start < 0 || end < 0 || source.indexOf(from, start + from.length) >= 0) {
        throw new Error(`Không xác định được đoạn ${name} trong ${path}.`);
      }
      blocks.push({ name, start, end });
    }
  }
  return blocks.sort((a, b) => a.start - b.start)
    .map(({ name, start, end }) => `#### ${name}\n\n${codeBlock(source.slice(start, end))}`)
    .join('\n\n');
}

function codeBlock(code, language = 'javascript') {
  let length = 3;
  for (const [run] of code.matchAll(/`+/g)) length = Math.max(length, run.length + 1);
  const fence = '`'.repeat(length);
  return `${fence}${language}\n${code.trimEnd()}\n${fence}`;
}

function moduleTitle(path) {
  const layer = path.startsWith('src/presentation/tag/') ? ' (TAG)' : '';
  return `${basename(path)}${layer}`;
}

function renderCode() {
  const chapters = groups.map(([title, sources]) => {
    const modules = sources.flatMap(sourceFiles).map((path) =>
      `### ${moduleTitle(path)}\n\n${codeBlock(readSource(path), path.endsWith('.json') ? 'json' : 'javascript')}`,
    );
    return [`## ${title}`, ...modules].join('\n\n');
  });
  const extracts = Object.entries(selections).map(([path, selectors]) =>
    `### ${moduleTitle(path)}\n\n${extractBlocks(path, selectors)}`,
  );
  const html = readSource('game/defaultBrowser.html');
  const options = ['gameLengthSelection', 'pirateModeSelection'].map((id) => {
    const match = html.match(new RegExp(`<select\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/select>`));
    if (!match) throw new Error(`Không tìm thấy tùy chọn ${id} khi tạo ván.`);
    return match[0];
  });
  return [...chapters, ['## Quy tắc trong các lớp giao diện',
    'Những khối dưới đây trích nguyên văn phần xử lý gameplay. Các hàm dựng màn, animation và CSS được lược để tập trung vào luồng tính năng.',
    ...extracts, `### Tùy chọn khi tạo ván\n\n${codeBlock(options.join('\n\n'), 'html')}`,
  ].join('\n\n')].join('\n\n');
}

function renderAnalysisRequest(version, snapshot) {
  return `# Yêu cầu phân tích gameplay Tech Industry Tycoon

Phiên bản ${version} · Bản xuất ${snapshot}

Phân tích gameplay hiện tại của Tech Industry Tycoon dựa trên mã nguồn đính kèm. Mục tiêu là hiểu các hệ thống đang vận hành ra sao, tìm vấn đề đáng sửa và đề xuất cải thiện gameplay, cân bằng hoặc tính năng mới.

## Gameplay hiện tại

Mô tả vòng chơi đầu, giữa và cuối ván. Làm rõ người chơi làm gì để phát triển và phát hành game, kiếm tiền, mở công nghệ, thuê người và mở rộng studio. Phân tích cách review, doanh số, fan, hợp đồng, Máy trạm, lab và console tác động qua lại. Nêu các điều kiện mở khóa, chi phí và ngưỡng có ảnh hưởng lớn đến quyết định của người chơi.

## Cân bằng và chiều sâu quyết định

Chỉ ra lựa chọn có đánh đổi tốt, chiến thuật dễ lấn át các lựa chọn khác, điểm nghẽn tiến trình và vòng lặp khiến lợi thế hoặc thất bại tự khuếch đại. Phân biệt vấn đề suy ra trực tiếp từ công thức với giả thuyết cần chơi thử. So sánh vài tình huống cụ thể, chẳng hạn phát hành ngay với đợi lịch, một nền tảng với đa nền tảng, hoặc cải thiện Máy trạm với tuyển thêm người.

## Thay đổi đáng thử

Xếp đề xuất theo ưu tiên. Với mỗi đề xuất, nêu vấn đề, thay đổi cụ thể, quyết định nào của người chơi sẽ khác, hệ thống nào chịu tác động và tiêu chí kiểm chứng. Đề xuất cả chỉnh sửa nhỏ có thể thử sớm và ý tưởng tính năng mở thêm quyết định có ý nghĩa. Ghi rõ con số nào có trong mã và con số nào là giả định để thử cân bằng.
`;
}

function isInsideRepo(path) {
  const fromRoot = relative(realpathSync(root), path);
  return fromRoot === '' || (!isAbsolute(fromRoot) && !/^\.\.(?:[\\/]|$)/.test(fromRoot));
}

if (values.help) {
  console.log(`npm run export:gameplay -- [--out <thư mục ngoài repo>]\nMặc định: ${defaultOutput}`);
} else {
  const out = values.out === undefined ? defaultOutput : resolve(values.out);
  if (isInsideRepo(out)) throw new Error('Chọn thư mục xuất ngoài repo.');
  const code = renderCode();
  const { version } = JSON.parse(readSource('game/package.json'));
  const snapshot = createHash('sha256').update(code).digest('hex').slice(0, 12);
  const main = `# Mã gameplay Tech Industry Tycoon\n\nPhiên bản ${version} · Bản xuất ${snapshot}\n\nCác khối mã giữ nguyên nội dung nguồn. Các module giao diện có trích đoạn được gom ở phần cuối để đọc cùng mã gameplay.\n\n${code}\n`;
  mkdirSync(out, { recursive: true });
  if (isInsideRepo(realpathSync(out))) throw new Error('Thư mục xuất thực tế nằm trong repo.');
  for (const name of [mainName, analysisRequestName]) {
    const existing = lstatSync(join(out, name), { throwIfNoEntry: false });
    if (existing && !existing.isFile()) throw new Error(`Đích ${name} phải là một tệp thường.`);
  }
  for (const [name, content] of [[mainName, main], [analysisRequestName, renderAnalysisRequest(version, snapshot)]]) {
    const target = join(out, name);
    writeFileSync(target, content, 'utf8');
    console.log(`${target} (${Buffer.byteLength(content)} byte)`);
  }
}
