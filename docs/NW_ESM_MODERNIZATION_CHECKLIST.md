# Checklist nâng NW.js, dependency và rewrite core sang ESM/ES6

Tài liệu này là lộ trình nâng core/runtime theo hướng hiện đại, local-only, không giữ Steam/cloud/workshop. Mục tiêu là nâng NW.js, Chromium, dependency, module system và cấu trúc core lên mới, nhưng gameplay, save/load, UI logic và mọi hành vi người chơi thấy được phải giữ nguyên bản chất.

Ngày chốt mốc tham chiếu: 2026-06-13.

## Quyết định nền

- [x] Game mới chạy local-only: không Steam, không cloud save, không workshop, không Greenworks/native Steam module.
- [x] Gameplay, save/load, UI logic, balancing, timing, data ID, rendering/audio behavior và workflow người chơi hiện có là baseline bất biến.
- [x] CẤM THAY ĐỔI bản chất gameplay, save/load, UI logic hoặc bất kỳ hành vi người chơi thấy được nào khi chỉ đang nâng core/runtime/API/dependency/module system.
- [x] Save/load hiện có là baseline bất biến: CẤM THAY ĐỔI save schema v8, tên field, ID platform/topic/research hoặc behavior load/save slot v8 nếu không có quyết định riêng.
- [x] Baseline save cho lộ trình NW/ESM chỉ chốt **version 8** (`GameManager.VERSION = 8`). Save cũ v1–v7 **không** nằm trong phạm vi regression bắt buộc; migrator v1–v7 giữ trong code nhưng không cần test/smoke cho từng bước nâng runtime.
- [x] Nếu API cũ hoặc logic lỗi thời cần sửa để chạy trên NW/core mới, phải bọc bằng adapter hoặc migration tương đương để kết quả runtime vẫn giữ nguyên bản chất.
- [x] Nếu phát hiện bug thật trong core, được sửa như bug riêng có test chứng minh; bản sửa không được đổi gameplay, save/load, UI logic hoặc workflow ngoài phạm vi bug đó.
- [x] Package npm là nguồn dependency chính; không commit vendor library thủ công nếu có package phù hợp.
- [x] Nếu một thư viện không có package npm đáng tin hoặc quá cũ, thay bằng thư viện hiện đại tương đương.
- [ ] Vendor file trong `game/libs` và `game/Scripts` chỉ được giữ tạm trong giai đoạn chuyển tiếp.
- [ ] Build output có thể copy/bundle package vào payload, nhưng source of truth vẫn là `package.json` và lockfile.

## Mục tiêu cuối

- [ ] Desktop chạy trên NW.js mới nhất đã chốt cho đợt migration.
- [ ] Core runtime chuyển sang ESM/ES6 với `src/main.js` làm entry chính.
- [ ] `game/defaultBrowser.html` load bundle/entry mới, không phụ thuộc `game/compressed/codeNw.js` kiểu concat legacy.
- [ ] API NW cũ qua `require("nw.gui")` được thay bằng adapter dùng API NW hiện đại.
- [ ] Dependency ngoài được quản lý bằng npm package hoặc được thay thế bằng package mới.
- [ ] Gameplay, save/load, UI logic và workflow người chơi tiếp tục hoạt động như cũ sau khi nâng core/runtime.
- [ ] Desktop local, web test và Android/Capacitor có đường chạy riêng, không trộn API desktop-only vào WebView.

## Phiên bản đích cần xác nhận lại trước khi làm

Các mốc dưới đây là trạng thái kiểm tra ngày 2026-06-13, phải chạy lại lệnh trước khi bắt đầu migration thật.

- [ ] `npm view nw version` hiện đang trả `0.112.0`.
- [ ] `npm view jquery version` hiện đang trả `4.0.0`.
- [ ] `npm view jquery-ui version` hiện đang trả `1.14.2`.
- [ ] `npm view jquery-migrate version` hiện đang trả `4.0.2`.
- [ ] `npm view jszip version` hiện đang trả `3.10.1`.
- [ ] `npm view bluebird version` hiện đang trả `3.7.2`.
- [ ] `npm view gsap version` hiện đang trả `3.15.0`.
- [ ] `npm view @createjs/easeljs version` hiện đang trả `2.0.0-beta.4`.
- [ ] `npm view @createjs/tweenjs version` hiện đang trả `2.0.0-beta.4`.
- [ ] `npm view createjs version` hiện đang trả `1.0.1`, nhưng cần kiểm tra chất lượng/package owner trước khi dùng.
- [ ] `npm view soundjs version` hiện đang trả `1.0.1`, nhưng cần kiểm tra chất lượng/package owner trước khi dùng.
- [ ] `npm view preload-js version` hiện đang trả `0.6.3`, nhưng cần kiểm tra chất lượng/package owner trước khi dùng.

## Chiến lược package

- [ ] Thêm dependency qua `npm install`, không copy tay file `.js` từ CDN vào `game/libs`.
- [ ] Dùng lockfile để khóa dependency.
- [ ] Build bằng `esbuild` để bundle dependency vào output runtime.
- [ ] Nếu cần asset/CSS của package, copy bằng script build có kiểm soát.
- [ ] Không import trực tiếp từ `node_modules` trong HTML runtime nếu muốn build portable.
- [ ] Xóa dần `game/Scripts/jquery-*`, `game/libs/*.js` vendor cũ sau khi package thay thế đã chạy xanh.
- [ ] Mỗi package thay thế phải có test hoặc smoke test phủ workflow đang dùng.

## Mapping dependency đề xuất

| Hiện tại | Hướng mới |
|---|---|
| NW binary copy từ thư mục cha | Dùng package `nw` hoặc script tải runtime khóa version |
| jQuery 1.7.2 | `jquery@4.0.0` |
| jQuery UI 1.8.19 | `jquery-ui@1.14.2` hoặc thay dần bằng UI custom nếu ít dùng |
| RequireJS | Bỏ, thay bằng ESM import/dynamic import |
| JSZip 3.2.1 | `jszip@3.10.1` nếu còn cần zip local |
| Bluebird | Bỏ, dùng native `Promise`, chỉ giữ nếu API riêng thật sự cần |
| GSAP TweenMax/TimelineMax 1.x | `gsap@3.15.0` với wrapper tạm nếu cần |
| EaselJS/TweenJS/CreateJS cũ | Ưu tiên adapter; dùng package CreateJS nếu tin cậy, hoặc thay bằng PixiJS/Canvas native theo phạm vi rewrite |
| SoundJS/PreloadJS cũ | Ưu tiên thay bằng Web Audio/Howler và asset loader tự viết nhỏ |
| jquery.simplemodal | Thay bằng modal/dialog component riêng hoặc jQuery UI dialog mới |
| jquery.touch-punch/wipetouch | Thay bằng Pointer Events native |
| jquery.transit | Thay bằng CSS transitions/Web Animations API/GSAP |
| jquery.arctext | Thay bằng CSS/SVG/canvas text riêng nếu còn cần |
| RoyalSlider | Thay bằng component slider nhẹ hoặc tự viết nếu scope nhỏ |
| mkdirp.js | Bỏ, dùng `fs.mkdir(..., { recursive: true })` trong Node mới |
| Greenworks/Steam/cloud/workshop | Xóa khỏi runtime và build |

## Nguyên tắc rewrite

- [ ] Mỗi mốc chỉ đổi một nhóm rủi ro chính: runtime, dependency, module system, hoặc rendering/audio.
- [ ] Không sửa trực tiếp `game/compressed/codeNw.js`; mọi thay đổi logic đi qua `src/`.
- [ ] CẤM THAY ĐỔI gameplay/save/UI logic/rendering/audio/timing/balancing/data ID trong các giai đoạn nâng core/NW/ESM. Refactor chỉ được đổi cấu trúc code, không đổi kết quả runtime mong muốn.
- [ ] Public mod API cũ chỉ giữ nếu vẫn muốn hỗ trợ mod cũ. Nếu không, ghi rõ mod API mới và xóa compatibility layer cũ.
- [ ] API desktop-only phải nằm sau adapter, không gọi trực tiếp `nw`, `fs`, `path`, `process` trong module dùng chung web/mobile.
- [ ] ESM strict mode là chuẩn mới; mọi implicit global phải được khai báo hoặc import rõ ràng.
- [ ] Logic gameplay, UI logic và save/load cần có test hành vi, không phụ thuộc việc giữ nguyên từng dòng code cũ.

## Giai đoạn 0: dọn phạm vi local-only

- [x] Tạo nhánh riêng: `codex/nw-esm-modernization`.
- [x] Xóa hoặc vô hiệu hóa đường Steam/Greenworks trong `game/steamIntegration/`.
- [x] Xóa hoặc vô hiệu hóa cloud save/share code/workshop/UGC nếu không còn dùng.
- [x] Xóa menu, button, text và code path liên quan Steam/cloud/workshop.
- [x] Cập nhật docs ghi rõ bản mới chỉ chạy local.
- [x] Chạy `npm run verify` trên core hiện tại sau khi dọn phạm vi.
- [x] Chạy `npm run build:web` để xác nhận web payload build được.
- [x] Chạy `npm run build:mobile` để xác nhận payload WebView build được.
- [ ] Smoke web qua trình duyệt và xác nhận main menu boot được nếu web vẫn là target.
- [x] Smoke desktop runtime thủ công: game boot/chạy ổn theo xác nhận trực quan ngày 2026-06-13.

## Giai đoạn 1: khóa save/load version 8

Phạm vi: chỉ save **v8** (format hiện tại). Save v1–v7 không regression bắt buộc trong lộ trình này.

- [x] Ghi snapshot save v8 làm baseline trước khi đổi runtime (`tests/fixtures/save-baseline/v8-minimal.json`).
- [x] Viết regression test contract v8: `GameManager.VERSION`, key DataStore (`slot_*` / header slot), `SaveGameData` header, body keys top-level (`tests/save-load-baseline.test.js`).
- [x] Regression serializer, desktop/mobile converter và load/save slot v8 vẫn chạy qua test parity hiện có (`serializers-parity`, `persistence-core-parity`, `game-manager-native-parity`).
- [ ] Tạo `storage-adapter` nếu cần cho NW mới (chuyển sang Giai đoạn 2); adapter phải giữ nguyên dữ liệu đọc/ghi slot v8.
- [x] Không đổi `GameManager.VERSION = 8`, schema save v8, tên field, ID platform/topic/research trong save v8.
- [ ] Nếu phát hiện bug thật trong save/load v8, sửa như bug riêng và chứng minh bằng test tối thiểu.
- [x] ~~Xác nhận save cũ v1–v7 vẫn load được sau mỗi bước nâng runtime~~ — **ngoài phạm vi** (đã chốt chỉ quan tâm v8).
- [x] ~~Regression migrator v1→v8 từng bước~~ — **ngoài phạm vi** (migrator giữ nguyên trong code, không test bắt buộc).

## Giai đoạn 2: runtime adapter và NW mới

- [x] Tạo `src/platform/runtime-env.js` để phát hiện `desktop-nw`, `web`, `android`.
- [x] Tạo `src/platform/nw-adapter.js` bọc: open external URL, fullscreen, reload, close app, focus window, clear cache, window close hook.
- [x] Thay `require("nw.gui").Window.get()` trong `src/core/platform-shim.js` và `src/boot/splash-startup.js` bằng adapter.
- [x] Thay `require("nw.gui").App.closeAllWindows()` bằng adapter.
- [x] Thay `require("nw.gui").Shell.openExternal(...)` bằng adapter (qua `PlatformShim.openUrlExternal`).
- [x] Thêm dependency dev `nw@0.112.0` và manifest `build/nw-runtime.manifest.json`.
- [x] Cập nhật `tools/setup-dev-runtime.mjs` đọc manifest và ưu tiên runtime từ npm package.
- [x] Cập nhật `tools/run-dev-game.mjs` launch NW SDK, DevTools gắn trong cửa sổ game (`--auto-open-devtools-for-tabs`); port 9222 cho `chrome://inspect`.
- [x] Thêm `tools/nw-dev-runtime.mjs` và `.npmrc` (`nwjs_build_type=sdk`) để đảm bảo bản SDK (có DevTools).
- [x] Cập nhật `game/package.json` chromium-args cho remote debugging NW mới.
- [x] Test unit `tests/platform-runtime.test.js` cho RuntimeEnv và NwAdapter.
- [ ] Smoke desktop NW 0.112: menu, new game, save/load v8, UI flow, audio cơ bản, canvas level 1 chạy như cũ.
- [ ] Kiểm tra quyền Node trong DOM theo tài liệu NW mới (fs/path trong splash EULA vẫn hoạt động).

## Giai đoạn 3: dựng ESM build chính

- [ ] Tạo `src/main.js` làm entry ESM.
- [ ] Cấu hình `esbuild` bundle từ `src/main.js`.
- [ ] Output mới thay dần `game/compressed/codeNw.js`.
- [ ] Tạo `src/compat/legacy-prototypes.js` chỉ cho những prototype extension còn cần.
- [ ] Tạo `src/platform/storage-adapter.js` nếu cần, nhưng phải giữ nguyên contract save/load hiện có.
- [ ] Tạo `src/platform/asset-loader.js` thay dần PreloadJS nếu chọn bỏ CreateJS loader.
- [ ] Bỏ `build/parts.json` khỏi build chính khi module graph ESM đã đủ.
- [ ] Cập nhật `npm run verify` để kiểm bundle ESM.

## Giai đoạn 4: module hóa core theo lớp

- [ ] Chuyển `src/boot/` sang ESM, chỉ để side effect boot ở entry.
- [ ] Chuyển `src/framework/` sang ESM trước vì ít dính DOM/game state.
- [ ] Chuyển `src/domain/models/` sang class/function export rõ ràng.
- [ ] Chuyển `src/domain/content/` sang ESM nhưng không đổi ID nếu ID đó xuất hiện trong gameplay/save.
- [ ] Chuyển `src/persistence/` sang ESM nhưng không đổi schema hoặc behavior save/load.
- [ ] Chuyển `src/domain/simulation/` sang ESM, giữ test gameplay xanh.
- [ ] Chuyển `src/core/` sang ESM, đặc biệt `GameManager`, `Sound`, `Localization`, `DataStore`.
- [ ] Chuyển `src/presentation/ui/` sang ESM sau khi jQuery mới hoặc UI thay thế đã ổn, nhưng không đổi UI logic hoặc workflow.
- [ ] Chuyển `src/presentation/visuals/` sang ESM sau khi render adapter ổn.
- [ ] Xử lý `src/_monolith/remainder.js` cuối cùng: chia nhỏ hoặc rewrite sạch theo domain mới.

## Giai đoạn 5: nâng hoặc thay UI dependency

- [ ] Cài `jquery@4.0.0` qua npm nếu vẫn giữ jQuery.
- [ ] Cài `jquery-ui@1.14.2` qua npm nếu vẫn giữ jQuery UI.
- [ ] Thêm `jquery-migrate` tạm thời để rà API cũ, sau đó gỡ khỏi build chính.
- [ ] Thay `$("a").live("touchend", ...)` bằng `$(document).on("touchend", "a", ...)`.
- [ ] Thay `$.browser.msie` bằng feature detection hoặc xóa hẳn quirk IE.
- [ ] Thay `$.ajax(...).complete(...)` bằng `.always(...)` hoặc `fetch`.
- [ ] Thay `.bind/.unbind/.delegate/.undelegate` bằng `.on/.off`.
- [ ] Thay `simplemodal`, `touch-punch`, `wipetouch`, `transit`, `arctext`, `royalslider` bằng package mới hoặc code nhỏ riêng.
- [ ] Kiểm tra dialog chính, slider tạo game/engine, drag canvas, modal notification và main menu hoạt động như baseline cũ.

## Giai đoạn 6: render, animation và audio

- [ ] Tạo adapter render để code gameplay không phụ thuộc trực tiếp CreateJS cũ, nhưng kết quả render/ticker/animation phải tương đương baseline.
- [ ] Quyết định giữ Canvas/CreateJS hay chuyển sang PixiJS/Canvas native.
- [ ] Nếu giữ CreateJS, chỉ dùng package npm đáng tin và bọc qua adapter.
- [ ] Nếu thay CreateJS, rewrite sprite sheet, ticker, bitmap animation và stage management theo engine mới.
- [ ] Cài `gsap@3.15.0` nếu dùng GSAP cho animation.
- [ ] Tạo wrapper tạm cho `TweenMax`/`TimelineMax` nếu cần migration dần.
- [ ] Thay SoundJS bằng Web Audio API hoặc Howler nếu package SoundJS không đáng tin.
- [ ] Thay PreloadJS bằng asset loader tự viết nhỏ hoặc loader của engine render mới.
- [ ] Kiểm tra animation nhân vật, điểm design/technology, progress bar, level overlay, conference, achievements toast.
- [ ] Kiểm tra audio background, click effect, pause/resume, mute, preload và autoplay sau tương tác đầu tiên.

## Giai đoạn 7: local mod API nếu còn cần

- [ ] Quyết định có giữ mod API không.
- [ ] Nếu giữ mod API cũ, expose compatibility globals có kiểm soát.
- [ ] Nếu làm mod API mới, dùng ESM manifest mới và ghi version API.
- [ ] Không giữ code workshop/Steam cho mod.
- [ ] Test `dev-mods/` local nếu vẫn hỗ trợ mod local.
- [ ] Xóa `game/mods/TAG_Mod` khỏi smoke bắt buộc nếu không còn là target.

## Giai đoạn 8: cập nhật toolchain

- [ ] Cập nhật `package.json` với dependency npm mới.
- [ ] Cập nhật `build.mjs` thành build ESM chính.
- [ ] Cập nhật `tools/build-web.mjs` theo output ESM.
- [ ] Cập nhật `tools/build-mobile.mjs` để WebView không load desktop-only module.
- [ ] Thay `tools/check-free-vars.mjs` bằng lint/module graph check phù hợp ESM hoặc cập nhật nó.
- [ ] Cập nhật `vitest.config.js` cho module alias nếu có.
- [ ] Nâng devDependency: `acorn`, `esbuild`, `vitest`, Capacitor nếu cần.
- [ ] Đổi `npm run verify` để kiểm ESM bundle, test save/load hiện có và smoke asset.

## Giai đoạn 9: xác minh cuối

- [ ] `npm run verify` xanh.
- [ ] `git diff --check` không báo lỗi whitespace.
- [ ] Desktop NW mới boot tới main menu.
- [ ] New game vào được garage level 1.
- [ ] Tạo game nhỏ, chờ ra review và sales vài tuần.
- [ ] Save/load slot **v8** hoạt động như cũ sau khi nâng core/runtime.
- [ ] Không còn code path Steam/cloud/workshop trong runtime chính.
- [ ] Đổi ngôn ngữ không lỗi.
- [ ] Build web smoke xanh nếu web còn là target.
- [ ] Build Android smoke xanh nếu Android còn là target.
- [ ] Không còn vendor dependency cũ trong HTML chính.

## Rủi ro cần theo dõi

- [ ] jQuery 4 bỏ nhiều API mà code và plugin cũ đang dùng.
- [ ] GSAP 3 đổi API lớn so với `TweenMax`/`TimelineMax`.
- [ ] CreateJS/package thay thế có thể đổi lifecycle, ticker, asset loading và audio behavior.
- [ ] NW/Chromium mới có thể đổi chính sách autoplay, file URL, mixed Node context, CSP và storage quota.
- [ ] ESM strict mode sẽ làm lộ implicit global/biến chưa khai báo từng được legacy script cho qua.
- [ ] Rủi ro lớn nhất là vô tình đổi gameplay/save/UI logic/rendering/audio/timing/balancing khi refactor; mọi thay đổi behavior phải bị test bắt hoặc được ghi thành quyết định riêng ngoài lộ trình nâng core.

## Định nghĩa hoàn tất

- [ ] Không còn phụ thuộc `build/parts.json` cho core chính.
- [ ] `game/defaultBrowser.html` load entry/bundle ESM chính.
- [ ] `require("nw.gui")` không còn xuất hiện trong `src/` và `game/js/`.
- [ ] `game/steamIntegration/` không còn được runtime chính load.
- [ ] Code cloud save/workshop/Steam đã bị xóa hoặc tách khỏi build chính.
- [ ] Dependency vendor cũ trong `game/Scripts` và `game/libs` đã được thay bằng npm package hoặc code mới.
- [ ] Save/load slot **v8** có regression test xanh sau khi nâng core/runtime.
- [ ] README, docs architecture và checklist mặc định đã cập nhật theo runtime local-only mới.
