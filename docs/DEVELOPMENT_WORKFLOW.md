# Quy Trình Phát Triển

Dự án đang phát triển trực tiếp trên core hiện tại. Mọi thay đổi mới nên đi qua source trong `src/`, có test core phù hợp, rồi build ra runtime desktop hoặc APK khi cần.

## Vòng Lặp Làm Tính Năng

1. Sửa logic trong `src/` hoặc thành phần giao diện trong `game/tag-ui/`.
2. Nếu thêm file vào bundle core, khai báo đường dẫn đúng thứ tự trong `build/parts.json`. Sau khi kiểm tra thay đổi file, global hoặc thứ tự nạp runtime, chạy `npm run docs:runtime-map` và `npm run docs:runtime-map:check`.
3. Nếu thêm asset, đặt vào thư mục payload tương ứng. Icon của giao diện TAG đặt trong `game/tag-ui/Img/SVG/`.
4. Nếu sửa hoặc thêm bản dịch, sửa file trong `game/i18n/languages/` rồi chạy `npm run build:i18n`.
5. Nếu đổi hành vi, thêm hoặc cập nhật test theo hợp đồng core/runtime mong muốn.
6. Chạy các bước kiểm tra tự động.

```powershell
npm run verify
git diff --check
```

7. Để kiểm tra bản Windows, chạy game bằng NW.js SDK.

```powershell
npm run dev:game
```

`npm run dev:game` tự chuẩn bị NW.js SDK từ package `nw`, mặc định bật remote debugging ở `http://127.0.0.1:9222` và mở DevTools **gắn trong cửa sổ game** (`--auto-open-devtools-for-tabs`). Nếu cần chạy không DevTools, dùng `npm run dev:game -- --no-devtools`; nếu chỉ muốn bật cổng debug (cho `chrome://inspect`) nhưng không tự mở DevTools, dùng `npm run dev:game -- --no-open-devtools`. Trong game: **F12** để mở/đóng DevTools.

8. Nếu tính năng thêm hoặc sửa UI, mở bản web và kiểm tra theo [hướng dẫn kiểm thử UI TAG](QUICK_TEST.md#kiểm-thử-giao-diện-tag-trên-web).

```powershell
npm run web
```

9. Khi cần kiểm tra APK:

```powershell
npm run apk:debug
```

`setup:dev-runtime` chỉ cần dùng khi muốn copy runtime NW.js SDK vào `game/` dưới dạng file local ignored. Nếu chỉ muốn export payload sang thư mục game cha, chạy `npm run export:game`.

## Công Cụ Build Và Đối Chiếu

| Lệnh | Dùng khi |
|---|---|
| `npm run build` | Biên dịch module core và sinh bản dịch. |
| `npm run verify` | Chạy Vitest, build, kiểm tra tài nguyên, cú pháp bundle và biến tự do. |
| `npm run dev:game:no-build` | Mở payload Windows đã build. |
| `npm run dev:game:wait` | Mở bản Windows và giữ terminal tới khi game đóng. |
| `npm run web -- --quick-test` | Mở bản web cục bộ có QuickTest để kiểm tra giao diện. |
| `npm run validate-assets` | Kiểm tra đường dẫn tài nguyên mà công cụ có thể nhận diện từ cấu hình và bundle. |
| `node tools/diff-structure.mjs <tệp...>` | So sánh thứ tự token với `HEAD` khi refactor giữ nguyên hành vi. |
| `node tools/diff-strings.mjs <tệp...>` | So sánh các chuỗi với `HEAD`, gồm khóa bản dịch và lưu trữ. |
| `node tools/diff-numbers.mjs <tệp...>` | So sánh các hằng số với `HEAD`. |

## Đầu Ra Có Thể Sinh Lại

- `build/web/` và `build/mobile-www/` là payload được Git bỏ qua. Có thể sinh lại bằng `npm run build:web` và `npm run build:mobile`.
- `game/compressed/codeNw.js` và `game/i18n/languages.js` là bundle runtime đang được theo dõi trong Git. Cập nhật chúng từ source bằng lệnh build.

## Khi Chạy Bản Web Tĩnh

`npm run web` build payload vào `build/web/` rồi serve qua HTTP tại `http://127.0.0.1:4179/`.

Tuỳ chọn thường dùng:

```powershell
npm run web -- --port 4200
npm run web -- --no-build --port 4179
npm run web -- --quick-test
npm run build:web
```

Bản web tĩnh không dùng runtime NW.js, tắt mod đọc thư mục và ẩn các nút chỉ có ý nghĩa trong desktop như Mods/Exit. Không mở trực tiếp `index.html` bằng file path; phải chạy qua HTTP server để asset và storage hoạt động ổn định.

Tùy chọn `--quick-test` mở phiên debug tại `http://127.0.0.1:4180/` theo mặc định và đọc trực tiếp mã nguồn QuickTest trong `game/mods/techtycoon-quickTest/`. Xem [cách sử dụng và chỉnh QuickTest](QUICK_TEST.md#mod-quicktest).

## Khi Thêm Hoặc Sửa Giao Diện TAG

1. Mở một màn TAG có tác vụ tương tự trong game. Dùng CSS và ảnh chụp màn đó để đối chiếu khoảng cách, phân cấp nội dung, kích thước nút, icon và trạng thái được chọn, bị khóa hoặc có lỗi.
2. Dùng lại thành phần TAG phù hợp cho hộp thoại, nút, thẻ, danh sách và trạng thái. Đặt nội dung chính và thao tác xác nhận ở vị trí dễ thấy, kể cả khi danh sách dài hoặc bản dịch xuống dòng. Dùng khoảng cách, nhãn, icon và màu trạng thái để phân nhóm. Tránh viền nhấn một bên chỉ để trang trí.
3. Tự viết SVG cho icon mới và lưu tệp trong `game/tag-ui/Img/SVG/`. Chỉ dùng lại icon trong repo nếu nó đúng nghĩa và hợp với nét vẽ, tỷ lệ, độ tương phản của màn TAG. Kiểm tra SVG ở kích thước hiển thị thực tế trong chế độ sáng và tối. Tất cả icon UI phải đến từ một trong hai nguồn này.
4. Mở tính năng bằng luồng thật của game. Dùng QuickTest, bản lưu thử hoặc kịch bản debug cục bộ để chuẩn bị trạng thái nếu màn chỉ xuất hiện muộn trong tiến trình. Khi bàn giao, ghi rõ các màn, chế độ hiển thị và thao tác đã thử theo [hướng dẫn kiểm thử UI TAG](QUICK_TEST.md#kiểm-thử-giao-diện-tag-trên-web).

## Quy Tắc Source

- Core trong `src/` dùng ESM và được esbuild đóng gói thành script đồng bộ. `build/parts.json` ghi thứ tự khởi tạo. Dùng import tĩnh đến module đứng trước và tra phụ thuộc vòng lúc sử dụng qua `src/runtime/compatibility.js`.
- Build thường và production cùng biên dịch theo mục tiêu `chrome58`. Khi đổi cú pháp, kiểm tra cả build thường lẫn production. Khi thêm API trình duyệt, kiểm tra riêng trên WebView và NW.js hoặc dùng adapter hiện có.
- `game/i18n/languages.js` là output runtime. Source bản dịch nằm trong `game/i18n/languages/*.js`.
- Không đổi tên global/API public nếu chưa kiểm tra mod/save game.
- Key save game, key localization, DataStore key và string gameplay phải giữ ổn định.
- Thêm tính năng mới vào namespace/thư mục hiện có trước khi tạo global mới.
- Test mới ưu tiên hành vi core/runtime mong muốn.

## Khi Thêm Module Mới

- Content: `src/domain/content/`
- Logic mô phỏng: `src/domain/simulation/`
- Model/save: `src/domain/models/` hoặc `src/persistence/`
- Hành vi UI: `src/presentation/ui/`. Các mẫu, CSS và tài nguyên giao diện TAG nằm trong `game/tag-ui/` và HTML vào game.
- Visual/canvas: `src/presentation/visuals/`
- Platform/native/WebView: `src/platform/`

## Khi Thêm Ngôn Ngữ Mới

1. Tạo file `game/i18n/languages/<code>.js`.
2. File phải bắt đầu bằng `var Languages = Languages || {};`.
3. Gán pack chính bằng `Languages["<code>"] = { "values": [...] };`.
4. Nếu có credits, thêm các key cùng file: `<code>_moderators`, `<code>_topContributors`, `<code>_qualityAssurance`, `<code>_html`, `<code>_discussionLink`.
5. Thêm `<code>` vào `game/i18n/languages/manifest.json`.
6. Chạy `npm run build:i18n`.

Runtime vẫn load `game/i18n/languages.js` một lần như game hiện tại, nên tách file chỉ ảnh hưởng workflow phát triển.

## Khi Export Desktop

`npm run export:game` copy payload từ `game/` sang thư mục game cha, nhưng không thay runtime binary như `nw.exe`, `TechIndustryTycoon.exe`, DLL NW hoặc temp runtime.

## Khi Build APK

1. `npm run mobile:sync`
2. `cd android`
3. `.\gradlew.bat assembleDebug`

Hoặc dùng lệnh gọn:

```powershell
npm run apk:debug
```

APK debug nằm tại:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Trong APK hiện tại, WebView dùng `AndroidModBridge` để đọc mod ngoài app từ `/sdcard/Tech Industry Tycoon/mods` khi người dùng cấp quyền quản lý tệp.
