# Smoke Test Checklist

Run after **every** `npm run build` while decompiling.

## Build

- [ ] `npm run build` exits 0
- [ ] `game/compressed/codeNw.js` exists and size > 900 KB

## Boot (manual — run `npm run export:game`, then launch GameDevTycoon.exe or nw.exe)

- [ ] Splash screen appears
- [ ] Main menu opens (Continue / New / Load / Settings)
- [ ] No immediate error overlay

## New game

- [ ] New → company name → Continue
- [ ] Garage office loads (level 1)
- [ ] Can open game definition dialog
- [ ] Can start developing a small game

## Time progression

- [ ] Pause / unpause works
- [ ] Advance at least 4 in-game weeks
- [ ] Cash / date update in status bar

## Save / load

- [ ] Save to slot 1
- [ ] Return to main menu → Load slot 1
- [ ] State restored (cash, week, company name)

## Release path (stretch — run weekly)

- [ ] Complete and release one game
- [ ] Review screen shows
- [ ] Sales appear in sidebar

## Notes

| Date | Build | Result | Notes |
|------|-------|--------|-------|
| 2026-06-11 | vanilla-1.7.9 | | baseline |
| 2026-06-11 | split-phase2 | OK | 01-game-flags + 02-polyfills |
| 2026-06-11 | split-phase2b | OK | + 03-logger + 04-platform-shim + dev-mod deploy |
| 2026-06-11 | split-phase2c | OK | + 05–10 (GameManager, Steam, DataStore…) |
| 2026-06-11 | split-phase3a | OK | + 11–16 (ResourceKeys, Splash, Sound, Canvas…) |
| 2026-06-11 | split-phase3b | | + 17–22 models (Booth, Company, Game, Genre…) |
| 2026-06-11 | split-phase3c | | + 23–31 gameplay (Trends, Sales, Platforms, Topics…) |
| 2026-06-11 | split-phase3d | | + 32–37 (DecisionNotif, Contracts, Knowledge, Settings…) |
| 2026-06-11 | split-phase4 | | + 38–46 (UI, VisualsManager, Research, Training…) |
| 2026-06-11 | split-complete | | + 47–73 (animations, serializers, Greenworks); remainder empty |
| 2026-06-11 | split-ui-parts | | 38-ui → 35 IIFE files + FeatureRegistry |
| 2026-06-11 | split-phase7 | OK | character, general, missions, research, decisions, animations |
| 2026-06-11 | layer1-rename | | semantic paths + build/parts.json |
| 2026-06-11 | structure-v2 | OK | 53 files re-homed (ui/shell|develop|company|feedback|widgets, serializers/, sprite-sheets/); output hash byte-identical (92A95F51…); npm test pass |
| 2026-06-11 | layer3-wave1+2 | OK | 38/127 file đổi tên biến + comment VN (docs/REFACTOR_CHECKLIST.md); verify: node --check từng file + bundle + npm test 4/4; game smoke-test OK |
| 2026-06-11 | layer3-wave3 | OK | +19 file (57/127): UI nhỏ-vừa, core (logger/localization/resource-keys), visuals nhỏ; verify đủ bộ xanh |
| 2026-06-11 | layer3-wave4 | OK | +7 file (64/127): missions, sales-events, sound, custom-alert, flipping-counter, research-training, develop-console; sales-cards hoãn (bug stageObject) |
| 2026-06-11 | layer3-wave5 | OK | +7 file (71/127): polyfills, platform-shim, splash-startup, windows-integration, tutorial, modals, ui/feedback/reviews; verify đủ bộ xanh |
| 2026-06-11 | layer3-wave6 | OK | +13 file (84/127): 8 decisions + topics/platforms/training/research-items/big-projects. **FIX 2 bug scope do split** (scam1 `d`, interviewQ2 `f`); thêm tools check-free-vars + diff-strings; verify đủ bộ xanh |
| 2026-06-11 | layer3-wave7 | OK | +6 file (90/127): lõi kinh tế — knowledge, reviews (engine chấm điểm), project-contracts, achievements, sales + sales-cards (hết hoãn; bug gốc `stageObject` giữ 1:1). Verify: node --check + diff-strings + free-vars + **so khớp số literal** từng file; bundle + npm test xanh |
| 2026-06-11 | layer3-wave8 | OK | +2 file (92/127): general.js (tick tuần, công thức D/T/R, conference) + media.js (544 dòng — 21 story đổi tên theo id, getETADescription). Quirk mới ghi nhận: `genre` không tồn tại trong getAudienceWeighting; addRange GUID vô nghĩa trong getNewNotifications. Verify đủ bộ xanh |
| 2026-06-11 | layer3-wave9 | OK | +3 file (95/127): trọn bộ model lớn — company.js, game.js, character.js (format save: giữ nguyên property + key viết tắt nSR/nFC/nS/so, dF/tF…). **Bug gốc mới ghi nhận**: _doContractWork kiểm tra `this.isWorking` thiếu `()` — luôn truthy; randomCalled = NaN ở phiên chơi đầu. Verify đủ bộ xanh |
| 2026-06-11 | layer3-wave10 | OK | +4 file (99/127): game-manager.js (799 dòng — máy trạng thái dev, save/load, vòng lặp draw/tick) + data-store.js (4 backend storage) + savegame-migrator.js + savegame-converter.js. **Bug gốc mới**: `"Bugfixing"` vs id `"BugFixing"` trong updateFeatures; `isNan()` (typo) trong migrate v2→3. Verify đủ bộ xanh |
| 2026-06-11 | layer3-wave11 | OK | +3 file (102/127): visuals-manager.js (601 dòng — sân khấu văn phòng/lab, scroll zone) + canvas-manager.js (3 IIFE: CanvasManager + GameManager lab-projects + contracts) + ui/init.js (hub UI, lưới thông báo GSAP). Thêm tools **diff-numbers.mjs** + **diff-structure.mjs** (so token: property/keyword/literal theo thứ tự — biến đã chuẩn hoá). Quirk giữ: `diff`/`maxW`/`maxH`/`h`/`i`/`x`/`y` implicit global; typo `heigth` ×2. Verify đủ bộ xanh |
| 2026-06-12 | layer3-wave12 | OK | +3 file (105/127): nhóm visuals nhân vật — character-overlay.js (368 dòng — animation, điểm bay, overlay đào tạo) + project-worker-visual.js (worker vô danh 2 lab + IsometricCompanyNameVisual implicit global) + game-status-bar.js. **Bug gốc mới ghi nhận**: saveState ghi key `pong` nhưng loadState đọc `pongAnimation` — trạng thái pong không bao giờ khôi phục. Verify đủ bộ xanh (4 tool/file + free-vars + bundle + npm test 4/4) |
| 2026-06-12 | layer3-wave13 | OK | +3 file (108/127): hạ tầng animation — bitmap-animation-factory.js (factory 5 lớp sprite; BitmapAnimationX chung câu var; CharacterNameVisual implicit global) + composite-bitmap-animation.js (ghép lớp vào canvas cache đồng bộ theo lớp 0; storyboard chia sẻ tham chiếu) + animation-sprite-sheets.js (khi làm wave13 còn dùng chung IIFE với lowres/hires, đã xử lý dứt ở `layer3-iife-cleanup`). Verify lúc đó bỏ node --check cho fragment cũ, 3 diff tool chạy được nhờ tokenizer; bundle + npm test 4/4 xanh |
| 2026-06-12 | layer3-wave14 | OK | +3 file (111/127): trọn nhóm ui/company — staff.js (tìm/thuê nhân viên; 7 register tmpX trong _generateJobApplicants, bảng tên nhại người nổi tiếng) + conference.js (booth picker + animation hội chợ, bảng flip đếm khách) + maintenance.js (card bảo trì console custom). **3 bug gốc mới ghi nhận** (maintenance, xác minh beautified 8020/8028/7942): clearMaintenanceCards truyền id thay vì object; nhánh satisfaction `122 <` chết; maintenanceShapes không bao giờ được đổ. Verify đủ bộ xanh |
| 2026-06-12 | layer3-wave15 | OK | +3 file (114/127): ui/develop phần 1 — features.js (chọn feature theo stage, DOM write gom theo tick) + release-game.js (animation XP phát hành; tmpR 7 phase; XP áp cả khi VỨT game) + pickers.js (4 overlay Topic/Platform/Genre/Engine). **2 bug gốc mới** (features, xác minh beautified 9162 + 4 hit find("bolder")): 5 lời gọi maxFont đảo thứ tự đối số → NO-OP; global `workloads` không tồn tại trong nhánh chết. Verify đủ bộ xanh |
| 2026-06-12 | layer3-wave16 | OK | +3 file (118/127 — đếm lại: đợt 15 ghi nhầm "114", thực 115 trước đợt): game-definition.js (dialog Game Concept 2 màn — nơi định nghĩa UI.maxFont/_updateFeatureListContainer; tmpF 7 phase) + notifications-dialog.js (dispatcher 19 case "{X}" + dialog typewriter chung) + jquery-typewrite.js (plugin typewrite + post-mortem insights). **3 bug gốc mới** (xác minh beautified 11643/11656/11668): getGameSizeDurationFactor gọi vứt kết quả; 2 điều kiện always-true (so game với chính nó) → bộ đếm knowledge platform-genre/audience không lọc. Verify đủ bộ xanh |
| 2026-06-12 | layer3-wave17 | OK | +5 file cuối (123/127, còn 4 data-only): platform/greenworks.js + ui/shell/new-game-load-save.js + cloud-save.js + greenworks-workshop.js + game-end-trial.js. Layer 3 checklist hết file chưa làm (0 open). Verify: node --check từng file + diff-strings/diff-numbers/diff-structure, check-free-vars chỉ còn quirk gốc `e` trong greenworks.js, build --no-deploy + node --check bundle + npm test xanh |
| 2026-06-12 | layer3-iife-cleanup | OK | Xoá hết FRAGMENT/IIFE vắt qua file: company-names/settings-gameplay tách câu `var`; animation-sprite-sheets.js chỉ còn namespace, lowres/hires tự bọc IIFE + guard ISLOWRES. Verify: node --check từng file + bundle, sprite key parity lowres=true/false (307 key), token literal parity, check-free-vars, build --no-deploy + npm test xanh |
| 2026-06-12 | layer3-sprite-low-hires | OK | +2 file (125/127): animation-sprite-sheets-lowres.js + animation-sprite-sheets-hires.js. Đổi alias namespace cục bộ `a` → `spriteSheets`, giữ nguyên toàn bộ key/property sprite và data. Verify: node --check 2 file, diff-strings/diff-numbers, sprite key parity lowres=true/false, build --no-deploy + node --check bundle + npm test xanh |
| 2026-06-12 | layer3-closed-layer2-parity-start | OK | Đóng Layer 3 chính thức: 125/127 file ✅, 2 file ➖ intentional non-code/stub (`boot/copyright.js`, `_monolith/remainder.js`), 0 file ⬜. Tạo Layer 2 parity checklist + harness Vitest chạy song song refactor/monolith theo lát cắt logic thuần; runtime NW thật tạm bỏ qua theo yêu cầu. npm test 26/26 xanh |
| 2026-06-12 | layer2-p3-models-core-platform | OK | Mở rộng Layer 2 parity lên 72 test: serializers/content/simulation/persistence/core + P3 an toàn trong Node cho General/GameTrends, Booth/Notification/Character/Game/Company, State/DataStore/SupportPacks/FeatureRegistry. Runtime NW thật vẫn tạm bỏ qua theo yêu cầu |
| 2026-06-12 | layer2-heavy-simulation | OK | Thêm parity Node-safe cho Sales/Reviews/Achievements/Media + literal parity cho 4 module heavy simulation. npm test xanh 79/79; runtime NW/game thật vẫn tạm bỏ qua theo yêu cầu |
| 2026-06-12 | layer2-game-manager-native | OK | Thêm parity Node-safe cho GameManager/Steam/Greenworks/WindowsIntegration + literal parity. npm test xanh 85/85; runtime NW/native thật vẫn tạm bỏ qua theo yêu cầu |
| 2026-06-12 | layer2-ui-visual-source | OK | Mở rộng literal/source parity cho boot/core nhỏ, UI lớn, VisualsManager và visual classes. npm test xanh 85/85; runtime DOM/canvas/NW thật vẫn tạm bỏ qua theo yêu cầu |
| 2026-06-12 | layer2-boot-core-helpers | OK | Thêm behavior parity Node-safe cho polyfills/Logger/ResourceManager/PlatformShim browser branch. npm test xanh 89/89; runtime DOM/canvas/NW thật vẫn tạm bỏ qua theo yêu cầu |
| 2026-06-12 | layer2-ui-core-visuals-node | OK | Thêm 9 test behavior Node-safe cho Sound, CustomAlert, UpdateNotifications, FlippingCounter, visual nhỏ, GameStatusBar và animation wrappers. npm test xanh 98/98; runtime DOM/canvas/NW/audio thật vẫn tạm bỏ qua theo yêu cầu |
| | | | |
