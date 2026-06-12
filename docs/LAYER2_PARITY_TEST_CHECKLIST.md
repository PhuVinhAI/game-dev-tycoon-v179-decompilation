# Layer 2 — Parity Test Checklist

> Mục tiêu: mọi file đã refactor ở Layer 3 phải có kiểm chứng tự động phù hợp. Hiện tạm bỏ qua runtime NW.js thật; test trong Node/Vitest chỉ áp dụng cho logic thuần, data, source/literal parity và các module có thể stub an toàn.

## Quy tắc

1. Mỗi test mới phải chạy cùng một case trên **refactor** và **monolith** nếu module là logic thuần.
2. Monolith runtime dùng lát cắt từ `src/_monolith/beautified.js`, không eval nguyên `codeNw.source.js` trong Node vì bundle kích hoạt DOM/NW/Steam lúc load.
3. File UI/visual/native không ép unit-test giả môi trường thật; đánh dấu `PENDING-NW` nếu cần runtime thật sau này.
4. Data-only dùng parity key/literal/syntax thay vì test hành vi giả.
5. `npm test` phải xanh trước khi đánh dấu một nhóm là OK.

## Test Harness

| Hạng mục | Trạng thái | File | Ghi chú |
|---|---|---|---|
| Runtime lát cắt monolith/refactor | ✅ | `tests/helpers/game-runtime.js` | `getRuntimePair()` chạy cùng case trên hai context VM |
| Literal parity helper | ✅ | `tests/helpers/literal-parity.js` | So string/number literal giữa refactor và lát cắt monolith; bỏ qua directive `"use strict"` vì không phải dữ liệu gameplay |
| Source parity baseline | ✅ | `tests/parity/source-parity.test.js` | Bao phủ manifest + syntax 125 file Layer 3 |
| Behavioral parity baseline | ✅ | `tests/parity/logic-parity.test.js` | Bắt đầu với model/level/resource/sprite |

## Coverage Hiện Tại

| Nhóm | File | Loại test | Trạng thái | Ghi chú |
|---|---|---|---|---|
| Layer 3 source manifest | 125 file refactor | manifest + syntax | ✅ | `build/parts.json` chứa đủ 125 file; parse Acorn từng file |
| Literal parity đợt đầu | game-genre, genre, game-state, save-game-data, level-calculator, resource-keys, animation-sprite-sheets* | string/number parity | ✅ | Dùng cho nhóm vừa có behavioral parity/data parity |
| Model basics | `game-state.js`, `game-genre.js`, `genre.js`, `save-game-data.js` | refactor vs monolith behavior | ✅ | Enum, weighting, save/load, parse header |
| LevelCalculator | `level-calculator.js` | refactor vs monolith behavior | ✅ | XP/level/progress, feature/mission XP; ghi nhận quirk gốc `getXpForLevel(2.5) => NaN` |
| ResourceKeys | `resource-keys.js` | refactor vs monolith behavior | ✅ | Hi-res/low-res resource path |
| AnimationSpriteSheets | `animation-sprite-sheets*.js` | refactor vs monolith key parity | ✅ | 307 key cho lowres và hires |

## Queue Tiếp Theo

| Ưu tiên | Nhóm | File | Loại test dự kiến | Trạng thái |
|---|---|---|---|---|
| P1 | Serializers | `persistence/serializers/*.js` | refactor vs monolith load/save roundtrip | ⬜ |
| P1 | Content data | `topics.js`, `platforms.js`, `training.js`, `research/items.js`, `research/big-projects.js` | key/literal parity + helper pure behavior | ⬜ |
| P1 | Simulation pure-ish | `missions.js`, `sales-events.js`, `knowledge.js`, `project-contracts.js` | function-level parity với stubs | ⬜ |
| P2 | Persistence | `savegame-migrator.js`, `savegame-converter.js` | fixture migration/conversion parity | ⬜ |
| P2 | Core small | `localization.js`, `language-manager.js`, `settings-gameplay.js`, `update-checker.js`, `analytics.js` | behavior parity với stubs | ⬜ |
| P3 | Heavy simulation | `general.js`, `sales.js`, `reviews.js`, `media.js`, `achievements.js` | scenario parity với fixtures | ⬜ |
| P3 | Models lớn | `company.js`, `game.js`, `character.js` | save/load + deterministic RNG parity | ⬜ |
| PENDING-NW | UI/visual/native | `presentation/ui/**`, `presentation/visuals/**`, `platform/greenworks.js`, `steam.js`, `windows-integration.js`, `sound.js`, `canvas-manager.js` | cần NW/browser runtime thật hoặc sandbox lớn | ⏸ |

## Lệnh Verify

```powershell
npm test
node build.mjs --no-deploy
node --check ..\compressed\codeNw.js
node tools\check-free-vars.mjs
git diff --check
```

## Log

| Ngày | Mốc | Kết quả |
|---|---|---|
| 2026-06-12 | layer2-parity-baseline | ✅ 26 test xanh: 4 unit cũ + 22 parity/source tests. Runtime NW thật tạm bỏ qua theo yêu cầu. |
