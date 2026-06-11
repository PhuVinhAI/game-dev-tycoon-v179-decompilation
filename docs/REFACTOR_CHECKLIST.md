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
7. **Không còn FRAGMENT/IIFE vắt qua file**: mọi file trong `src/` tự `node --check` được (trừ data-only/stub không cần sửa logic). Các chỗ cũ đã tách:
   - `domain/content/company-names.js` kết thúc bằng `;`; `core/settings-gameplay.js` khai báo `var SettingsGameplay = {}` riêng.
   - `visuals/sprite-sheets/animation-sprite-sheets.js` chỉ khai báo namespace/API; `-lowres.js` và `-hires.js` tự bọc IIFE + guard `PlatformShim.ISLOWRES`.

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
| core/game-manager.js | 799 | ✅ | Bộ não điều phối: máy trạng thái dev, save/load, vòng lặp draw/tick, pause/speed, game over. **Bug gốc mới ghi nhận**: updateFeatures so `"Bugfixing"` nhưng id thật là `"BugFixing"` — nhánh chờ điểm bay không bao giờ chạy. Quirk: notifyIdleState được gọi kèm đối số nhưng không nhận; codingContest bỏ tham số staff; steamStore.saveToSlotAsync ghi đè tham số onError làm tên file; alias `b` → `manager`; thanh ghi tmpG/tmpA/tmpB/tmpL/tmpD ở transitionToState/finishEngine/getSaveGames/update/drawLoop |
| core/language-manager.js | 11 | ✅ | |
| core/resource-keys.js | 79 | ✅ | Quirk `throw new "..."` — giữ |
| core/sound.js | 116 | ✅ | `preload` là implicit global — giữ |
| core/resource-manager.js | 18 | ✅ | `rm`/`i`/`length` là implicit global — giữ nguyên |
| core/settings-gameplay.js | 37 | ✅ | Tự parse độc lập; khai báo `var SettingsGameplay = {}` riêng thay vì là declarator vắt từ company-names.js |
| core/analytics.js | 24 | ✅ | Giữ nguyên tên `ghg4`/`ghg5` |
| core/update-checker.js | 31 | ✅ | Quirk gốc: so version với chuỗi "1.7.8" |

## platform/ (4 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| platform/steam.js | 29 | ✅ | Quirk gốc: catch gọi exception thay vì callback — giữ |
| platform/windows-integration.js | 138 | ✅ | Chỉ chạy trên Win8. Bug gốc giữ: tile text luôn ra "Bestseller: undefined" |
| platform/support-packs.js | 14 | ✅ | |
| platform/greenworks.js | 298 | ✅ | Steam Workshop sync/publish/update. Quirk gốc giữ nguyên: error-path gọi `onProgress(e)` với `e` chưa khai báo; xoá folder temp retry EBUSY/ENOTEMPTY; thumbnail resize Hermite giữ cấu trúc token |

## framework/ (1 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| framework/feature-registry.js | 29 | ✅ | |

## domain/models/ (8 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| domain/models/booth.js | 9 | ✅ | |
| domain/models/company.js | 260 | ✅ | Property = format save — giữ nguyên. Quirk: getRandom với company mới làm randomCalled = NaN (không tua lại được phiên đầu); load() dựng game TRƯỚC khi khôi phục conferenceHype (tránh Game constructor "ăn" hype); save() đọc levelOverlay từ global VisualsManager; tên public sai chính tả calculateCurrentNofitications — GIỮ |
| domain/models/game.js | 164 | ✅ | Property = format save, nhiều key VIẾT TẮT: currentSales↔currentSalesCash, amountSold↔unitsSold, salesLog↔salesCashLog, nextSR/nFC/nS/so. Quirk: getRatioWorked tái sử dụng tham số staffMember làm id; save cũ không có "so" thì suy soldOut từ doanh thu |
| domain/models/game-state.js | 2 | ✅ | |
| domain/models/game-genre.js | 33 | ✅ | npm test 4/4 pass sau refactor |
| domain/models/genre.js | 5 | ✅ | |
| domain/models/character.js | 425 | ✅ | Máy trạng thái nhân vật + tick mỗi frame. BUG GỐC GIỮ: _doContractWork kiểm tra `this.isWorking` KHÔNG có () — luôn truthy (các _do* khác gọi hàm hẳn hoi). Quirk: _doTraining đốt 1 lần getRandom; trần T/D so `<=` còn R/S so `<`; training/company bị tái sử dụng làm trần stat/roll may mắn; tick dùng thanh ghi tmpC (cờ hồi efficiency -> overlay -> boost); _doWork tái sử dụng elapsed/tmpL/tmpG/tmpN; _calcFeature tmpA = GameManager -> tổng R; console.log debug còn sót; id 0 không bao giờ cần nghỉ phép (nextVacation chỉ gán khi thuê) |
| domain/models/notification.js | 117 | ✅ | Key "achivement" (typo) là format save — giữ |

## domain/simulation/ (14 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| domain/simulation/game-trends.js | 41 | ✅ | |
| domain/simulation/general.js | 302 | ✅ | Tick tuần + công thức D/T/R. Quirk: tên public sai chính tả broadCastNofificationComplete / getAudienceWeightinIndex — GIỮ; getAudienceWeighting throw tham chiếu `genre` không tồn tại; checkAndRemoveRetiredPlatforms không xoá gì; getR nhánh feature vứt kết quả; runConference dùng thanh ghi tmpB/C/L/G |
| domain/simulation/media.js | 544 | ✅ | 21 story var (c,f,d,k,m,l,g,n,q,p,s,u,t,r,v,A,z,B,D,E,w) → tên theo id; `b` → getETADescription (gán General.getETADescription). Quirk: getNewNotifications addRange GUID của Notification vào triggerNotificationsShown (vô nghĩa, vô hại); nhiều getNotification tái sử dụng tham số company làm text/console |
| domain/simulation/missions.js | 113 | ✅ | Quirk: getTopicMissionOverrides tham chiếu global `game` không tồn tại — giữ |
| domain/simulation/reviews.js | 228 | ✅ | Engine chấm điểm. Biến "thanh ghi" tmpR/V/A/B/W (minifier tái sử dụng cực mạnh) — chú thích từng giai đoạn. Quirk: `Reviews.topScore` không tồn tại (log undefined); vòng tìm platform min/max không cập nhật mốc; "use strict" ngoài IIFE |
| domain/simulation/sales.js | 317 | ✅ | Quirk: sellGame/sellConsole/generateMaintenancePoints tái sử dụng THAM SỐ company/week làm biến khác; getMMOIncome/getConsoleIncome có phép tính bị khai báo đè; chuỗi "off the market" của console bị vứt (không có notification); tham số console đặt tên `consolePlatform` (tránh shadow global console) |
| domain/simulation/sales-events.js | 133 | ✅ | Quirk: getSources concat() bỏ kết quả (TV/blog không được thêm) — giữ |
| domain/simulation/project-contracts.js | 215 | ✅ | Quirk: `contract` là IMPLICIT GLOBAL (m = contract = {...}); randomCount luôn trả max-1; nhánh `12 == basePoints` là dead code; researchedTopics lần sinh đầu là mảng ID nên except() không loại gì |
| domain/simulation/knowledge.js | 199 | ✅ | 5 helper ẩn danh a/b/c/f/d → add*Knowledge; `k` → playerKnowledge (DataStore "knowledge"). Quirk: style "opacity=0.5" sai cú pháp CSS; setTrainingKnowledge chỉ ghi company.knowledge; usePlayerKnowledge gán THAM CHIẾU |
| domain/simulation/media-trigger-notifications.js | 49 | ✅ | |
| domain/simulation/tutorial.js | 132 | ✅ | Đã-hiện lưu 2 nơi: settings máy + save company. Quirk: createSequel là hàm rỗng |
| domain/simulation/achievements.js | 288 | ✅ | Quirk: tên hàm public sai chính tả getWidthId / checkForAchievmentsNotCompletedOnSteam — GIỮ; lvl3Poster2/lvl4Poster3 có vế `\|\|` ngoài `&&` (TypeError tiềm ẩn nếu gameLog rỗng); perfectGame/11 isAchieved có side-effect + chung cờ pGAEarned; key fanBoy nhưng id "fanboy" |
| domain/simulation/level-calculator.js | 26 | ✅ | Pilot Layer 3 — xong |
| domain/content/company-names.js | 9 | ✅ | Data tên công ty; tự parse độc lập, kết thúc bằng `;` |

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
| ui/init.js | 444 | ✅ | Hub UI: overlay chuyển cảnh, format số, context menu canvas (văn phòng/lab/sales), panel Help/Settings/Mods, lưới bật-tắt thông báo (GSAP Draggable), credits dịch, dò font, patch jQuery.empty. Quirk giữ: `h/i/x/y` IMPLICIT GLOBAL trong _populateMessagesGrid (xác minh monolith); `UI.isTransitionVisible;`/`UI.overrideClick;` câu lệnh vô tác dụng; getLongNumberString cắt 3 ký tự cuối (giả định ".00"); `closeButton.zIndex = 8E3` gán lên object jQuery; điều kiện `1 != !container.length` |
| ui/modals.js | 144 | ✅ | Quirk giữ: throw chuỗi trong closeModal; closeAllDialogs mutate mảng khi đang duyệt |
| ui/shell/main-menu.js | 74 | ✅ | |
| ui/shell/mod-mismatch-dialog.js | 42 | ✅ | |
| ui/shell/main-menu-banner.js | 71 | ✅ | `showConfirmDismissBanner` là implicit global — giữ |
| ui/shell/newsletter-signup.js | 46 | ✅ | `showing` là implicit global — giữ |
| ui/shell/support-us.js | 43 | ✅ | |
| ui/shell/new-game-load-save.js | 327 | ✅ | Màn tạo game mới + preview nhân vật + load/save slot. Property save header/mod metadata giữ nguyên; showSaveView tự lưu ngay khi gặp slot trống |
| ui/shell/cloud-save.js | 288 | ✅ | Upload/download share code; zip `saveHeader`/`saveFile`/`L1`-`L4`; convert mobile/desktop. Quirk: DOM preview replace vẫn dùng register `s` theo cấu trúc gốc, không thành free var |
| ui/shell/greenworks-workshop.js | 193 | ✅ | Panel publish/update Steam Workshop trong Mods dialog; đọc package.json, fill form, lock field khi publish/update. Giữ typo class `modsPanelWorkshopButtoDisabled` |
| ui/shell/game-end-trial.js | 323 | ✅ | End-game score animation + trial/full purchase dialog. `purchaseGame` implicit global giữ nguyên API cũ; quirk sort-array compare bằng `0 < array` giữ nguyên |
| ui/shell/update-notifications.js | 34 | ✅ | Quirk gốc: `if (!Steam)` luôn false |
| ui/develop/game-definition.js | 304 | ✅ | Dialog Game Concept 2 màn; nơi định nghĩa UI.maxFont + _updateFeatureListContainer dùng chung. tmpF 7 phase trong closeGameDefinition. Quirk giữ: updateComboHint GÁN topic/genre/secondGenre vào currentGame (side effect trong hàm hint); game.features nhận THAM CHIẾU mảng module-level selectedFeatures; achievement writersBlock (focus ô tên 60s); maxFont tại file này gọi ĐÚNG thứ tự đối số (khác features.js) |
| ui/develop/features.js | 240 | ✅ | BUG GỐC GIỮ NGUYÊN: 5 lời gọi UI.maxFont trong onOpen đảo thứ tự đối số (find("bolder"/void 0, …) → jQuery rỗng, element = số) → guard chặn, cả 5 NO-OP; updateWorkloads tham chiếu global `workloads` không tồn tại trong nhánh ternary chết (beautified 9162). Quirk: selector ".staffName," dấu phẩy thừa; ghi đè method jQuery .width bằng chuỗi; DOM write gom theo tick (pendingDomWrites) |
| ui/develop/pickers.js | 278 | ✅ | Quirk giữ (xác minh 8406/8534): _getMaxFontSizeSimple truyền min size "2pt" chuỗi → so sánh số != chuỗi luôn true, cận dưới vô tác dụng; canDevelopMultiPlatform() gọi xong vứt; pickGenreClick gọi createDraggable TRONG vòng for; _selectGenre bấm lại chỉ reset nhãn nhưng vẫn gán game.genre; setGamePlatform throw chuỗi; pickTopicClick tham số đa hình ("research"/nút/undefined) |
| ui/develop/create-engine.js | 56 | ✅ | |
| ui/develop/develop-console.js | 116 | ✅ | |
| ui/develop/release-game.js | 231 | ✅ | tmpR 7 phase (kỷ lục register của dự án). XP áp trễ qua applyXpGains (OK hoặc XÁC NHẬN VỨT GAME đều áp); RNG seed = lastUpdate featureLog đầu; mọi callback check gameId chống load game khác giữa animation. Quirk: staff.filter(return !0) copy mảng; entry thứ 5 thông báo nối "{n}"; tween value qua props tự chế klug_* trên jQuery object |
| ui/develop/generic-project.js | 28 | ✅ | |
| ui/company/staff.js | 233 | ✅ | 7 register tmpX trong _generateJobApplicants (tmpP 4 phase). Quirk giữ: `selectedTests.first()` no-op; `(tmpD /= 1)` trong công thức chi phí; `card[0].id = void 0`; talentRange +0.2 vĩnh viễn khi roll ≥0.95; experience theo level lẻ còn qualityF floor bậc 1/5 |
| ui/company/contracts.js | 80 | ✅ | |
| ui/company/marketing.js | 32 | ✅ | |
| ui/company/research-training.js | 110 | ✅ | |
| ui/company/conference.js | 198 | ✅ | Quirk giữ: notification.buttonText chứa SỐ KHÁCH; guard `if (booth)` đứng sau khi đã dùng booth.id; createCrowdSprite không dùng tham số height, booth 3 đảo vùng sprite trái/phải; click window tăng tốc tween 0.9→1.4 |
| ui/company/maintenance.js | 195 | ✅ | BUG GỐC GIỮ NGUYÊN (beautified 8020/8028/7942): clearMaintenanceCards truyền id vào hàm mong object → remove không làm gì (vô hại vì empty() ngay sau); nhánh satisfaction `122 <` chết sau `99 <`; maintenanceShapes gán rỗng không bao giờ đổ. Quirk: tick listener khai 2 tham số nhưng chỉ được gọi 1 — `!unused` check 2 lần; removeMaintenanceCard bỏ tham số 2 |
| ui/company/boost-ui.js | 79 | ✅ | Quirk case 5 không gán màu — giữ |
| ui/feedback/reviews.js | 137 | ✅ | Quirk giữ: typo css("opactity") vô tác dụng; tween tick thủ công qua addTickListener |
| ui/feedback/sales-cards.js | 111 | ✅ | Tên 12/9 tham số đặt theo call site trong sales.js. BUG GỐC GIỮ NGUYÊN: rebuildCard nhánh cắt log >=40 tham chiếu `stageObject` không tồn tại (ReferenceError khi load save có game bán >=40 tuần — monolith y hệt). Quirk: updateSalesCard ghi đè tham số nextMaintenance làm card; removeSalesCard bỏ tham số animate; tick listener nhận thừa tham số |
| ui/feedback/game-history.js | 98 | ✅ | Quirk sort bỏ kết quả — giữ |
| ui/feedback/achievements-panel.js | 90 | ✅ | |
| ui/feedback/high-score-panel.js | 28 | ✅ | |
| ui/feedback/notifications-dialog.js | 155 | ✅ | Dispatcher trung tâm UI._showNotification: switch 19 case header sentinel "{X}" → dialog chuyên dụng; default = dialog chung typewriter 1-3 nút. Quirk giữ: side effect scale font các span #sidebar mỗi lần hiện notification có options; "{noButton}" là sentinel ẩn nút; optionIndex mặc định 2 khi không khớp class; tham số noBold của fitTitleText không bao giờ được truyền |
| ui/feedback/sidebar-notifications.js | 69 | ✅ | |
| ui/feedback/status-bar.js | 53 | ✅ | |
| ui/widgets/custom-alert.js | 118 | ✅ | `headerText` là implicit global — giữ |
| ui/widgets/flipping-counter.js | 101 | ✅ | `speed` là implicit global — giữ |
| ui/widgets/jquery-typewrite.js | 158 | ✅ | 2 IIFE: plugin $.fn.typewrite (tag [pause:]/[delay:slow], tick listener real-time riêng, RTL gom theo từ, click tăng tốc +2.5 clamp 1..10) + post-mortem report (gatherInsights). BUG GỐC GIỮ NGUYÊN (beautified 11643/11656/11668): getGameSizeDurationFactor gọi xong vứt kết quả; 2 điều kiện so game với CHÍNH NÓ luôn đúng → bộ đếm knowledge platform-genre/platform-audience không lọc genre/audience (bản topic-audience kế bên viết đúng). Quirk: "{n}" literal ngăn nhóm report; drmStrength ngoài 1/2/-1 → tmpK dùng rác phase trước |
| ui/widgets/context-menu.js | 54 | ✅ | |

## presentation/visuals/ (17 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| visuals/point-colors.js | 5 | ✅ | |
| visuals/canvas-manager.js | 239 | ✅ | 3 IIFE: (1) CanvasManager — 3 màn × 3-4 lớp canvas, frame-skip; (2) GameManager lab-projects — start/finish/cancel, finishCustomConsole (chuỗi tmpK/M/G/L/D tái sử dụng dày đặc), trọng số genre/audience; (3) GameManager contracts — thư Jason, start/finish/cancel hợp đồng. Quirk giữ: `maxW/maxH` IMPLICIT GLOBAL trong updateCanvasSizes; `return zone = ...` trong getLabCostPerMonth; tick listener tái sử dụng tham số elapsedMs làm notification |
| visuals/visuals-manager.js | 601 | ✅ | Sân khấu chính: nền theo level, máy tính theo slot, CharacterOverlay, nút Finish/thuê người, scroll 3 zone; IIFE 2: thẻ dự án + 13 worker × 2 lab. Quirk giữ: `diff` IMPLICIT GLOBAL (wipeMove); typo `heigth` ×2; style `opacity=0` sai cú pháp; 3 lệnh toScreenCoordinates vứt kết quả; guard scrollToZone so `offset().left != tmpD` (dương) vs left=-tmpD — gần như luôn đúng; nhánh `3===slot`/`4<slot` dead-code trong addCharacterOverlayToStage; getLabSign tái sử dụng cả 5 tham số; jQuery `.live()`; updateProjectCard được gọi 2 đối số nhưng chỉ nhận 1 |
| visuals/bitmap-animation-factory.js | 159 | ✅ | 3 thành phần: BitmapAnimationFactory (lắp 5 lớp chair→pants→hand→body→head; quần + tay chọn theo chỉ số HEAD — nguyên bản) + BitmapAnimationX (storyboard, tick theo gameTime, baseImage cache; khai báo CHUNG 1 câu var với factory) + CharacterNameVisual (IMPLICIT GLOBAL — giữ). Quirk: createScreenAnimation trả undefined ngoài NW/level 1-4; draw đệ quy tối đa 10 lần chờ spriteSheet; onFire nhân đôi tốc độ; `textBaseline = "alphabetical"`; thanh ghi tmpA/B/C/D/F |
| visuals/composite-bitmap-animation.js | 82 | ✅ | Bó nhiều BitmapAnimationX thành 1: lệnh phát cho từng lớp, vẽ ghép vào canvas cache đồng bộ theo LỚP 0 + chèn desk/keyboard/pc của overlay giữa các lớp. Quirk: tham số constructor không dùng; throw CHUỖI khi speedFactor lệch; mọi lớp chia sẻ CHUNG tham chiếu mảng storyboard (mỗi lớp tự splice — vẫn đúng vì draw chép frame/_animation từ lớp 0); draw return sớm nếu lớp 0 thiếu baseImage |
| visuals/game-status-bar.js | 164 | ✅ | Bảng trạng thái dự án (tên + D/T/Bugs/Remaining/Hype). Quirk: `bugs.x = this.x - 120` (this.x luôn 0); endDevelopment ghi thẳng GameManager.spawnedPoints = 0; tham số pointType tái sử dụng làm bóng điểm tra được; tmpA constructor (font family → toạ độ y) |
| visuals/level-overlay.js | 74 | ✅ | Key save "hwLabTVnimation" (typo) — giữ |
| visuals/points-display-visual.js | 78 | ✅ | |
| visuals/progress-bar-visual.js | 21 | ✅ | |
| visuals/character-overlay.js | 368 | ✅ | Animation nhân vật + điểm bay + overlay đào tạo. **BUG GỐC GIỮ**: saveState ghi pong vào key `pong` nhưng loadState đọc `pongAnimation` — trạng thái pong không bao giờ khôi phục (đã xác minh monolith). Quirk: spawnBugRemovePoint ghi đè tham số type làm RNG; tween fade chạy như side-effect trong điều kiện if (startResearching); `anim = ""` gán vô nghĩa; self/self2 cùng trỏ this; thanh ghi tmpL/M/G/N/A/B + tái sử dụng tham số (text/color/durationMs/delayMs/pointId) |
| visuals/project-worker-visual.js | 170 | ✅ | 2 class: ProjectWorkerVisual (worker vô danh HW/R&D lab — getCurrentProject/getAffordanceFactor do VisualsManager gắn vào theo ngân sách) + IsometricCompanyNameVisual (IMPLICIT GLOBAL — giữ). Quirk: RNG chung MersenneTwister(0) mức module; _spawnPoint vứt mảng tween; _doWork return giữa vòng bỏ điểm dư + tham số elapsed tái sử dụng làm project (tmpA); `textBaseline = "alphabetical"` (giá trị sai); setRndLabPosition case 11 chen giữa 5-6, không có default |
| visuals/hype-points-visual.js | 26 | ✅ | |
| visuals/circular-progress-visual.js | 27 | ✅ | |
| visuals/sprite-sheets/sprite-sheet-x.js | 4 | ✅ | |
| visuals/sprite-sheets/animation-sprite-sheets.js | 16 | ✅ | Namespace + getAllImages. Không còn fragment; lowres/hires tự bọc IIFE riêng. Quirk: getAllImages trả mảng rỗng (ảnh animation không preload) |
| visuals/sprite-sheets/animation-sprite-sheets-lowres.js | 788 | ✅ | Data sprite low-res; alias cục bộ `a` → `spriteSheets`, key/property sprite giữ nguyên; guard `!PlatformShim.ISLOWRES` return sớm |
| visuals/sprite-sheets/animation-sprite-sheets-hires.js | 651 | ✅ | Data sprite high-res; alias cục bộ `a` → `spriteSheets`, key/property sprite giữ nguyên; guard `PlatformShim.ISLOWRES` return sớm |

## persistence/ (12 file)

| File | Dòng | Trạng thái | Ghi chú |
|---|---|---|---|
| persistence/data-store.js | 258 | ✅ | 4 backend (null/win8/localStorage/steam cloud) — DataStore bị GÁN ĐÈ bằng backend được chọn; key storage giữ nguyên. Quirk: saveCanvasToFile bản web/steam gọi thẳng callback LỖI; steamStore.saveToSlotAsync ghi đè onError làm tên file cloud; getValue có tham số thứ 2 không dùng |
| persistence/save-game-data.js | 11 | ✅ | |
| persistence/savegame-migrator.js | 111 | ✅ | Migrate v1→v8 từng bước + upgradeHistory. **BUG GỐC GIỮ**: nhánh airCon v2→3 gọi `isNan()` (sai chính tả isNaN) — ReferenceError nếu save v2 có notification airCon (monolith y hệt, đã xác minh ×2). Quirk: hàm ease đa thức tái sử dụng cả 2 tham số; renamePlatform tái sử dụng data làm company |
| persistence/savegame-converter.js | 147 | ✅ | Đổi format desktop↔mobile (partsIds, weightings {weights,isInit}, ngày object, buttonText mảng, state/sex số). 2 hàm IMPLICIT GLOBAL to/fromMobileProjectContractSettings — giữ tên. Quirk: nhiều forEach tái sử dụng tham số index làm biến tạm; iconUri trích ký tự vị trí 38/40 (desktop) / 6/8 (mobile) |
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

**Tổng: 127 file** — ✅ 125 · ➖ 2 · ⬜ 0 _(cập nhật: đợt 19 — refactor Layer 3 cho animation-sprite-sheets-lowres/hires: đổi alias namespace cục bộ `a` thành `spriteSheets`, không đổi key/property sprite. Verify: node --check 2 file, diff-strings/diff-numbers, sprite key parity lowres=true/false, build --no-deploy + node --check bundle + npm test xanh)_

## Công cụ verify (Layer 3)

- `node tools/check-free-vars.mjs` — quét biến tự do đáng ngờ (phát hiện scope vỡ do tách IIFE).
- `node tools/diff-strings.mjs <file...>` — so multiset string literal với git HEAD (chuỗi = key localize/DataStore, không được lệch).
- `node tools/diff-numbers.mjs <file...>` — so multiset SỐ literal với git HEAD (hằng số cân bằng game không được lệch).
- `node tools/diff-structure.mjs <file...>` — so CHUỖI token với git HEAD sau khi chuẩn hoá tên biến thành `ID` (giữ nguyên tên thuộc tính sau dấu chấm, keyword, toán tử, literal) — bắt lỗi gõ nhầm tên method/property, thiếu/thừa câu lệnh khi chép tay. Với file vừa được tách khỏi fragment, dùng thêm tokenizer parity/sprite key parity vì HEAD cũ không parse độc lập.
- Quirk gốc đã xác minh ngược monolith (KHÔNG phải lỗi split): `h/x/y` implicit global trong ui/init.js;
  `e` chưa khai báo ở error-path greenworks.js; `genre` trong throw của platforms.js; `msg` trong interviews-finance.js.
