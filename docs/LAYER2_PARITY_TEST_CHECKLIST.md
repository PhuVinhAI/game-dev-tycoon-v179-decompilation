# Layer 2 - Parity Test Checklist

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
| Runtime lát cắt monolith/refactor | ✅ | `tests/helpers/game-runtime.js` | `getRuntimePair()` chạy cùng case trên hai context VM; có shim prototype/RNG tối thiểu cho logic thuần |
| Literal parity helper | ✅ | `tests/helpers/literal-parity.js` | So string/number literal giữa refactor và lát cắt monolith; bỏ qua directive `"use strict"` vì không phải dữ liệu gameplay |
| Source parity baseline | ✅ | `tests/parity/source-parity.test.js` | Bao phủ manifest + syntax 125 file Layer 3 |
| Behavioral parity baseline | ✅ | `tests/parity/logic-parity.test.js` | Model/level/resource/sprite |

## Coverage Hiện Tại

| Nhóm | File | Loại test | Trạng thái | Ghi chú |
|---|---|---|---|---|
| Layer 3 source manifest | 125 file refactor | manifest + syntax | ✅ | `build/parts.json` chứa đủ 125 file; parse Acorn từng file |
| Literal parity hiện tại | model basics + model lớn, boot/core nhỏ, UI/visual, level, resource, sprite, serializers, content P1, simulation P1/P3 heavy, data-store/support-packs, migrator/converter, language/analytics, game-manager/native | string/number parity | ✅ | Không áp dụng literal pair cho `GameFlags` vì repo đang giữ override debug khác monolith; `FeatureRegistry` không có counterpart trong monolith; `Localization` đã có behavior parity nhưng literal lệch 1 chuỗi do refactor tách prefix rõ hơn |
| Model basics | `game-state.js`, `game-genre.js`, `genre.js`, `save-game-data.js` | refactor vs monolith behavior | ✅ | Enum, weighting, save/load, parse header |
| LevelCalculator | `level-calculator.js` | refactor vs monolith behavior | ✅ | XP/level/progress, feature/mission XP; ghi nhận quirk gốc `getXpForLevel(2.5) => NaN` |
| ResourceKeys | `resource-keys.js` | refactor vs monolith behavior | ✅ | Hi-res/low-res resource path |
| AnimationSpriteSheets | `animation-sprite-sheets*.js` | refactor vs monolith key parity | ✅ | 307 key cho lowres và hires |
| Serializers | `persistence/serializers/*.js` | refactor vs monolith load/save roundtrip | ✅ | Topic, engine part, engine, feature, platform, company feature, spawned point |
| Content data | `topics.js`, `platforms.js`, `training.js`, `research/items.js`, `research/console.js`, `research/big-projects.js` | key/data/helper parity | ✅ | Catalog snapshots, research cost helpers, platform helpers, generated training |
| Simulation pure-ish | `missions.js`, `sales-events.js`, `knowledge.js`, `project-contracts.js` | function-level parity với stubs | ✅ | Mission weighting/publishing, sales events, knowledge merge/setters, contract generation |
| Simulation helpers P3 | `general.js`, `game-trends.js` | helper/scenario parity với stubs | ✅ | Date/cost/duration/label/base-point helpers, trend factor và rollover deterministic |
| Models P3 | `booth.js`, `notification.js`, `character.js`, `game.js`, `company.js` | constructor/save/load/helper parity với stubs | ✅ | Booth fields, Notification split/actions/sidebar, Character stats/vacation, Game save/load/post-mortem, Company date/capability/collection/save-load |
| Persistence | `savegame-migrator.js`, `savegame-converter.js` | fixture migration/conversion parity | ✅ | v5->v8 migration, desktop/mobile roundtrip |
| Core small | `localization.js`, `language-manager.js`, `settings-gameplay.js`, `update-checker.js`, `analytics.js` | behavior parity với stubs | ✅ | Localization lookup/html, Steam language map, settings flags, update check/no-op analytics |
| Boot/core helpers P3 | `polyfills.js`, `logger.js`, `platform-shim.js`, `resource-manager.js` | behavior parity với stubs | ✅ | Prototype helpers/quirks, Logger load/save/alert/warning overlay, ResourceManager cache/remove, PlatformShim browser branch/version/script path. |
| Core/platform P3 | `state-machine.js`, `data-store.js`, `support-packs.js`, `feature-registry.js` | behavior/source parity + regression | ✅ | State enum, DataStore local backend/settings/score/slot, SupportPacks cache/purchase; FeatureRegistry là refactor-only regression |
| Heavy simulation P3 | `sales.js`, `reviews.js`, `media.js`, `achievements.js` | scenario parity với fixtures + literal parity | ✅ | Sales core/weekly tick/console, Reviews generic + `rateGame`, Achievements catalog/Steam/predicates, Media scheduled/trigger/story helpers |
| Game manager/native P3 | `game-manager.js`, `steam.js`, `greenworks.js`, `windows-integration.js` | Node-safe behavior parity + literal parity | ✅ | GameManager pause/speed/save/progress/rank/budget/language; Steam unavailable/available wrapper; Greenworks disabled/enabled public helpers; WindowsIntegration inert WinRT gate. Runtime NW/native thật vẫn ở `PENDING-NW`. |
| UI/core/visual Node-safe P3 | `sound.js`, `custom-alert.js`, `update-notifications.js`, `flipping-counter.js`, `points-display-visual.js`, `progress-bar-visual.js`, `hype-points-visual.js`, `circular-progress-visual.js`, `game-status-bar.js`, `sprite-sheet-x.js`, `bitmap-animation-factory.js`, `composite-bitmap-animation.js` | behavior parity với fake `createjs`/jQuery/DOM | ✅ | Sound manifest/playback/settings/mute, alert stacking/diagnostics, update notification gates, flipping counter setup/flip routing, visual state/draw commands, GameStatusBar transitions, animation wrapper save/load/tick. Không thay thế pixel/canvas/NW/audio thật. |
| UI/visual/source P3 | `presentation/ui/**`, `presentation/visuals/**`, `sound.js`, `canvas-manager.js`, `resource-manager.js`, `custom-alert.js`, `splash-startup.js`, `polyfills.js`, `logger.js`, `platform-shim.js`, `error-reporting.js`, `tutorial.js`, `update-checker.js` | literal/source parity | ✅ | Khóa string/number literal theo lát cắt monolith; một phần UI/core/visual đã có behavior Node-safe, phần DOM/canvas/NW thật vẫn cần smoke test runtime thật. |

## Queue Tiếp Theo

| Ưu tiên | Nhóm | File | Loại test dự kiến | Trạng thái |
|---|---|---|---|---|
| P3 | Game manager/native còn lại | `game-manager.js`, `steam.js`, `greenworks.js`, `windows-integration.js` | Node-safe behavior/source parity | ✅ |
| PENDING-NW | UI/visual/native behavior còn lại | `presentation/ui/**`, `presentation/visuals/**`, `platform/greenworks.js`, `steam.js`, `windows-integration.js`, `sound.js`, `canvas-manager.js` | cần NW/browser runtime thật hoặc sandbox lớn | ⏸ |

## Lệnh Verify

```powershell
npm test
node build.mjs --no-deploy
node --check game\compressed\codeNw.js
node tools\check-free-vars.mjs
git diff --check
```

## Log

| Ngày | Mốc | Kết quả |
|---|---|---|
| 2026-06-12 | layer2-parity-baseline | ✅ 26 test xanh: 4 unit cũ + 22 parity/source tests. Runtime NW thật tạm bỏ qua theo yêu cầu. |
| 2026-06-12 | layer2-serializers | ✅ Serializer parity thêm load/save roundtrip; tổng 40 test xanh. |
| 2026-06-12 | layer2-content-simulation-persistence-core | ✅ Content P1, simulation P1, persistence/core P2 đã có parity; tổng 60 test xanh. |
| 2026-06-12 | layer2-p3-models-core-platform | ✅ Thêm P3 an toàn trong Node: General/GameTrends, Booth/Notification/Character/Game/Company, State/DataStore/SupportPacks/FeatureRegistry; tổng 72 test xanh. |
| 2026-06-12 | layer2-heavy-simulation | ✅ Thêm parity Node-safe cho Sales/Reviews/Achievements/Media + literal parity; tổng 79 test xanh. Runtime NW/game thật vẫn tạm bỏ qua theo yêu cầu. |
| 2026-06-12 | layer2-game-manager-native | ✅ Thêm parity Node-safe cho GameManager/Steam/Greenworks/WindowsIntegration + literal parity; tổng 85 test xanh. Runtime NW/native thật vẫn tạm bỏ qua theo yêu cầu. |
| 2026-06-12 | layer2-ui-visual-source | ✅ Mở rộng literal/source parity cho boot/core nhỏ, UI lớn, VisualsManager và các visual classes; tổng vẫn 85 test xanh. Runtime DOM/canvas/NW thật vẫn tạm bỏ qua theo yêu cầu. |
| 2026-06-12 | layer2-boot-core-helpers | ✅ Thêm behavior parity Node-safe cho polyfills/Logger/ResourceManager/PlatformShim browser branch; tổng 89 test xanh. Runtime DOM/canvas/NW thật vẫn tạm bỏ qua theo yêu cầu. |
| 2026-06-12 | layer2-ui-core-visuals-node | ✅ Thêm 9 test behavior Node-safe cho Sound, CustomAlert, UpdateNotifications, FlippingCounter, visual nhỏ, GameStatusBar, SpriteSheetX/BitmapAnimationX/CompositeBitmapAnimation; tổng 98 test xanh. Runtime DOM/canvas/NW/audio thật vẫn tạm bỏ qua theo yêu cầu. |
