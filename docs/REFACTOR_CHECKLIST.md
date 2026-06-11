# Layer 3 — Checklist đổi tên biến + comment tiếng Việt

> Mục tiêu: đọc file nào hiểu file đó — biến/hàm cục bộ có tên mô tả, comment tiếng Việt giải thích vai trò.
> Trạng thái: ⬜ chưa làm · 🔶 đang làm · ✅ xong · ➖ data thuần (chỉ cần comment header)

## Quy tắc refactor (áp dụng cho MỌI file)

1. **CHỈ đổi tên** biến cục bộ (`var`), tham số hàm, hàm nội bộ khai báo trong IIFE.
2. **TUYỆT ĐỐI KHÔNG đổi:**
   - Tên global / API public: `GameManager`, `UI.showModalContent`, `LevelCalculator.getLevel`…
   - Tên property của object — đây là **format save game** và API mod: `company.cash`, `flags.trends`, `weeksUntilFired`…
   - Chuỗi ký tự — nhiều chuỗi là **key localize** hoặc key của `DataStore`: `"Sign up to our newsletter".localize()`, `"isNewsletterWidgetDisabled"`…
   - Biến gán không khai báo (implicit global, vd `showing = !0`, `showConfirmDismissBanner = …`) — có thể được file khác dùng.
   - Tên nội bộ GDT: `ghg4`–`ghg7` (theo PRODUCTION_MIGRATION.md).
3. **Comment tiếng Việt:**
   - Header file: module định nghĩa global nào, vai trò gì, phụ thuộc chính.
   - Mỗi hàm public: 1 dòng mô tả.
   - Logic khó hiểu (công thức, hack, edge case): comment giải thích, KHÔNG comment dòng hiển nhiên.
4. Tên biến mới bằng **tiếng Anh** mô tả vai trò (`weeklySales`, `dialogElement`…), không trùng tên global đang dùng trong cùng scope.
5. Sau mỗi file: `node --check <file>`. Sau mỗi đợt: `node build.mjs --no-deploy` + `node --check ../compressed/codeNw.js` + `npm test` xanh.
6. Cập nhật trạng thái vào bảng dưới ngay sau khi xong file.
7. **FRAGMENT — 3 file không tự parse một mình được** (câu lệnh/IIFE vắt qua nhiều file,
   chỉ verify được qua bundle):
   - `domain/content/company-names.js` — kết thúc bằng dấu phẩy; câu `var` chạy tiếp
     sang `core/settings-gameplay.js` (declarator `SettingsGameplay = {}` không có `var`).
   - `visuals/sprite-sheets/animation-sprite-sheets.js` — mở `if (ISLOWRES) {` không đóng.
   - `visuals/sprite-sheets/animation-sprite-sheets-hires.js` — mở đầu bằng `} else {`,
     đóng IIFE chung. (`-lowres.js` parse được một mình nhưng nằm trong if đó.)

## boot/ (4 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| boot/copyright.js | 7 | ➖ | Header bản quyền Greenheart — giữ nguyên |
| boot/game-flags.js | 49 | ✅ | Key trùng = override Steam (quirk gốc) |
| boot/polyfills.js | 214 | ✅ | Quirk giữ: remove() trả `this` khi không tìm thấy; groupBy trả mảng phẳng; pickRandom dùng RNG company |
| boot/splash-startup.js | 149 | ✅ | `labelText`/`splashScreen` là implicit global — giữ; resize ngoài splash → autosave + reload "auto" |

## core/ (13 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| core/logger.js | 109 | ✅ | Tên biến đã sạch sẵn — chỉ thêm comment VN |
| core/platform-shim.js | 148 | ✅ | Tên đã sạch — thêm comment VN; quirk: xhr desktop là hàm giả, dead code trong getScriptFile |
| core/error-reporting.js | 7 | ✅ | |
| core/localization.js | 98 | ✅ | Tên biến đã sạch sẵn — chỉ thêm comment VN |
| core/state-machine.js | 1 | ✅ | `State` là implicit global — giữ nguyên |
| core/game-manager.js | 799 | ⬜ | LỚN — làm sau cùng nhóm core |
| core/language-manager.js | 11 | ✅ | |
| core/resource-keys.js | 79 | ✅ | Quirk `throw new "..."` — giữ |
| core/sound.js | 116 | ✅ | `preload` là implicit global — giữ |
| core/resource-manager.js | 18 | ✅ | `rm`/`i`/`length` là implicit global — giữ nguyên |
| core/settings-gameplay.js | 27 | ✅ | FRAGMENT: declarator cuối của `var` từ company-names.js |
| core/analytics.js | 24 | ✅ | Giữ nguyên tên `ghg4`/`ghg5` |
| core/update-checker.js | 31 | ✅ | Quirk gốc: so version với chuỗi "1.7.8" |

## platform/ (4 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| platform/steam.js | 29 | ✅ | Quirk gốc: catch gọi exception thay vì callback — giữ |
| platform/windows-integration.js | 138 | ✅ | Chỉ chạy trên Win8. Bug gốc giữ: tile text luôn ra "Bestseller: undefined" |
| platform/support-packs.js | 14 | ✅ | |
| platform/greenworks.js | 261 | ⬜ | |

## framework/ (1 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| framework/feature-registry.js | 29 | ✅ | |

## domain/models/ (8 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| domain/models/booth.js | 9 | ✅ | |
| domain/models/company.js | 260 | ⬜ | Cẩn thận: property = format save |
| domain/models/game.js | 164 | ⬜ | Cẩn thận: property = format save |
| domain/models/game-state.js | 2 | ✅ | |
| domain/models/game-genre.js | 33 | ✅ | npm test 4/4 pass sau refactor |
| domain/models/genre.js | 5 | ✅ | |
| domain/models/character.js | 425 | ⬜ | LỚN |
| domain/models/notification.js | 117 | ✅ | Key "achivement" (typo) là format save — giữ |

## domain/simulation/ (14 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| domain/simulation/game-trends.js | 41 | ✅ | |
| domain/simulation/general.js | 302 | ⬜ | Tick tuần — quan trọng nhất |
| domain/simulation/media.js | 544 | ⬜ | LỚN |
| domain/simulation/missions.js | 113 | ✅ | Quirk: getTopicMissionOverrides tham chiếu global `game` không tồn tại — giữ |
| domain/simulation/reviews.js | 228 | ⬜ | |
| domain/simulation/sales.js | 317 | ⬜ | |
| domain/simulation/sales-events.js | 133 | ✅ | Quirk: getSources concat() bỏ kết quả (TV/blog không được thêm) — giữ |
| domain/simulation/project-contracts.js | 215 | ⬜ | |
| domain/simulation/knowledge.js | 199 | ⬜ | |
| domain/simulation/media-trigger-notifications.js | 49 | ✅ | |
| domain/simulation/tutorial.js | 132 | ✅ | Đã-hiện lưu 2 nơi: settings máy + save company. Quirk: createSequel là hàm rỗng |
| domain/simulation/achievements.js | 288 | ⬜ | |
| domain/simulation/level-calculator.js | 26 | ✅ | Pilot Layer 3 — xong |
| domain/content/company-names.js | 2 | ✅ | Data + FRAGMENT (kết thúc bằng dấu phẩy) |

## domain/content/ (15 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| domain/content/platforms.js | 318 | ✅ | Quirk giữ: throw nối biến `genre` không tồn tại; 2 hàm dev `_get*Graph` vứt kết quả |
| domain/content/topics.js | 182 | ✅ | Data thuần. Quirk giữ: id "Rythm" (typo) là key save; `"use strict"` lạc cuối file |
| domain/content/training.js | 308 | ✅ | `category`/`categoryDisplayName` là implicit global "biến chạy" — giữ |
| domain/content/research/items.js | 428 | ✅ | Data catalog; bảng tra theo bậc `v` ở cuối file |
| domain/content/research/console.js | 1 | ✅ | |
| domain/content/research/big-projects.js | 176 | ✅ | Bug gốc giữ: V6/V7 push `Research.ThreeDGraphicsV6/7` (undefined); grid.canResearch thiếu `== -1` |
| domain/content/decisions/core.js | 34 | ✅ | |
| domain/content/decisions/early-game.js | 98 | ✅ | Quirk: trigger firstMatureGame có side-effect đặt cờ |
| domain/content/decisions/milestones.js | 218 | ✅ | Quirk: inDevBailout hiển thị phí 25k nhưng trừ 5% |
| domain/content/decisions/staff-security.js | 50 | ✅ | 2 hàm đảo tên (f/d gốc) chuyển về random-events + interviews-finance (sửa scope vỡ do split) |
| domain/content/decisions/random-events.js | 126 | ✅ | **FIX bug split**: scam1 gọi `d()` ngoài scope → chép `scrambleName` vào file. Quirk: getRandom() bỏ kết quả — giữ |
| domain/content/decisions/piracy-legal.js | 172 | ✅ | |
| domain/content/decisions/office-upgrades.js | 129 | ✅ | Easter egg Portal 2 (cake) |
| domain/content/decisions/console-endgame.js | 99 | ✅ | |
| domain/content/decisions/interviews-finance.js | 204 | ✅ | **FIX bug split**: Q2 gọi `f()` ngoài scope → chép cặp hàm tên công ty vào file. Bug gốc giữ: hype luôn +2 (ưu tiên toán tử); `3 == lastPatentTroll` so object; case 2 OldEngine cộng fan dù báo mất; `msg` implicit global |

## presentation/ui/ (38 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| ui/init.js | 444 | ⬜ | Hub UI — LỚN |
| ui/modals.js | 144 | ✅ | Quirk giữ: throw chuỗi trong closeModal; closeAllDialogs mutate mảng khi đang duyệt |
| ui/shell/main-menu.js | 74 | ✅ | |
| ui/shell/mod-mismatch-dialog.js | 42 | ✅ | |
| ui/shell/main-menu-banner.js | 71 | ✅ | `showConfirmDismissBanner` là implicit global — giữ |
| ui/shell/newsletter-signup.js | 46 | ✅ | `showing` là implicit global — giữ |
| ui/shell/support-us.js | 43 | ✅ | |
| ui/shell/new-game-load-save.js | 315 | ⬜ | |
| ui/shell/cloud-save.js | 280 | ⬜ | |
| ui/shell/greenworks-workshop.js | 187 | ⬜ | |
| ui/shell/game-end-trial.js | 317 | ⬜ | |
| ui/shell/update-notifications.js | 34 | ✅ | Quirk gốc: `if (!Steam)` luôn false |
| ui/develop/game-definition.js | 304 | ⬜ | |
| ui/develop/features.js | 240 | ⬜ | |
| ui/develop/pickers.js | 278 | ⬜ | |
| ui/develop/create-engine.js | 56 | ✅ | |
| ui/develop/develop-console.js | 116 | ✅ | |
| ui/develop/release-game.js | 231 | ⬜ | |
| ui/develop/generic-project.js | 28 | ✅ | |
| ui/company/staff.js | 233 | ⬜ | |
| ui/company/contracts.js | 80 | ✅ | |
| ui/company/marketing.js | 32 | ✅ | |
| ui/company/research-training.js | 110 | ✅ | |
| ui/company/conference.js | 198 | ⬜ | |
| ui/company/maintenance.js | 195 | ⬜ | |
| ui/company/boost-ui.js | 79 | ✅ | Quirk case 5 không gán màu — giữ |
| ui/feedback/reviews.js | 137 | ✅ | Quirk giữ: typo css("opactity") vô tác dụng; tween tick thủ công qua addTickListener |
| ui/feedback/sales-cards.js | 111 | 🔶 | HOÃN: bug gốc tham chiếu `stageObject` chưa khai báo + 12 tham số — làm cùng đợt sales.js để đặt tên theo call site |
| ui/feedback/game-history.js | 98 | ✅ | Quirk sort bỏ kết quả — giữ |
| ui/feedback/achievements-panel.js | 90 | ✅ | |
| ui/feedback/high-score-panel.js | 28 | ✅ | |
| ui/feedback/notifications-dialog.js | 155 | ⬜ | |
| ui/feedback/sidebar-notifications.js | 69 | ✅ | |
| ui/feedback/status-bar.js | 53 | ✅ | |
| ui/widgets/custom-alert.js | 118 | ✅ | `headerText` là implicit global — giữ |
| ui/widgets/flipping-counter.js | 101 | ✅ | `speed` là implicit global — giữ |
| ui/widgets/jquery-typewrite.js | 158 | ⬜ | |
| ui/widgets/context-menu.js | 54 | ✅ | |

## presentation/visuals/ (17 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| visuals/point-colors.js | 5 | ✅ | |
| visuals/canvas-manager.js | 239 | ⬜ | |
| visuals/visuals-manager.js | 601 | ⬜ | LỚN |
| visuals/bitmap-animation-factory.js | 159 | ⬜ | |
| visuals/composite-bitmap-animation.js | 82 | ⬜ | |
| visuals/game-status-bar.js | 164 | ⬜ | |
| visuals/level-overlay.js | 74 | ✅ | Key save "hwLabTVnimation" (typo) — giữ |
| visuals/points-display-visual.js | 78 | ✅ | |
| visuals/progress-bar-visual.js | 21 | ✅ | |
| visuals/character-overlay.js | 368 | ⬜ | |
| visuals/project-worker-visual.js | 170 | ⬜ | |
| visuals/hype-points-visual.js | 26 | ✅ | |
| visuals/circular-progress-visual.js | 27 | ✅ | |
| visuals/sprite-sheets/sprite-sheet-x.js | 4 | ✅ | |
| visuals/sprite-sheets/animation-sprite-sheets.js | 5 | ⬜ | CẢNH BÁO: fragment IIFE mở — đóng ở cuối hires.js |
| visuals/sprite-sheets/animation-sprite-sheets-lowres.js | 780 | ➖ | Data sprite + nằm trong if của file trước |
| visuals/sprite-sheets/animation-sprite-sheets-hires.js | 646 | ➖ | Data sprite + FRAGMENT (`} else {` mở đầu) |

## persistence/ (12 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| persistence/data-store.js | 258 | ⬜ | Cẩn thận: key storage không đổi |
| persistence/save-game-data.js | 11 | ✅ | |
| persistence/savegame-migrator.js | 111 | ⬜ | Cẩn thận: logic migrate v1→v8 |
| persistence/savegame-converter.js | 147 | ⬜ | |
| persistence/serializers/topics-serializer.js | 4 | ✅ | |
| persistence/serializers/engine-parts-serializer.js | 4 | ✅ | |
| persistence/serializers/engine-serializer.js | 7 | ✅ | |
| persistence/serializers/feature-serializer.js | 5 | ✅ | |
| persistence/serializers/platforms-serializer.js | 5 | ✅ | |
| persistence/serializers/company-feature-serializer.js | 15 | ✅ | |
| persistence/serializers/spawned-points-serializer.js | 13 | ✅ | |

## Khác

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| bootstrap.js | 7 | ✅ | ES module, ngoài build — không node --check kiểu CJS |
| _monolith/remainder.js | 1 | ➖ | Stub |

**Tổng: 127 file** — ✅ 84 · ➖ 4 · 🔶 1 · ⬜ 38 _(cập nhật: đợt 6 — toàn bộ content data: 8 decisions + topics, platforms, training, research items/big-projects; **sửa 2 bug scope do tách file** (scam1 `d`, interviewQ2 `f` — xác minh ngược monolith); thêm tools/check-free-vars.mjs + tools/diff-strings.mjs)_

## Công cụ verify (Layer 3)

- `node tools/check-free-vars.mjs` — quét biến tự do đáng ngờ (phát hiện scope vỡ do tách IIFE).
- `node tools/diff-strings.mjs <file...>` — so multiset string literal với git HEAD (chuỗi = key localize/DataStore, không được lệch).
- Quirk gốc đã xác minh ngược monolith (KHÔNG phải lỗi split): `h/x/y` implicit global trong ui/init.js;
  `e` chưa khai báo ở error-path greenworks.js; `genre` trong throw của platforms.js; `msg` trong interviews-finance.js.
