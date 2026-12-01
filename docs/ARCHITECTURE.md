# Kiến Trúc

## Runtime

| Thành phần | Công nghệ |
|---|---|
| Shell desktop | NW.js SDK 0.121.0 |
| Shell Android | Capacitor WebView |
| HTML vào game | `game/defaultBrowser.html` |
| Logic game | `game/compressed/codeNw.js`, build từ `src/` |
| Mod loader desktop | `game/js/TechTycoon.js`, `game/js/modSupport.js` |
| Mod loader Android | `AndroidModBridge` + `game/js/modSupport.js` đọc `/sdcard/Tech Industry Tycoon/mods` khi có quyền |
| Render | EaselJS / Canvas 2D |
| UI | Giao diện TAG tích hợp trong core, dùng jQuery 1.7 và jQuery UI 1.8 |
| Audio | SoundJS / PreloadJS |
| Lưu trữ | `DataStore`, localStorage/WebView storage |

## Thứ Tự Load

`defaultBrowser.html` load thư viện trước, sau đó load:

```text
i18n/languages.js
compressed/codeNw.js
js/TechTycoon.js
js/mod-persistence.js
js/modSupport.js
tag-ui/Main.js
```

Giao diện TAG của Bellwood Studios nằm trong `game/tag-ui/` và được nạp trước khi mở menu chính. Khóa lưu `TAGMod` tiếp tục được dùng cho thiết lập và thống kê ở bản lưu cũ.

Core được viết bằng JavaScript hiện đại và ESM. esbuild đóng gói thành `codeNw.js` để HTML nạp đồng bộ. `src/runtime/compatibility.js` công bố các API core mà TAG và mod đọc từ window, đồng thời cho phép tra các phụ thuộc khởi tạo sau tại thời điểm sử dụng.

`i18n/languages.js` là bundle runtime sinh ra từ các source tách theo ngôn ngữ trong `game/i18n/languages/`, rồi build lại bằng `npm run build:i18n` hoặc bất kỳ lệnh `npm run build` bình thường.

## Bố Cục Source

| Path | Vai trò |
|---|---|
| `src/boot/` | Cờ startup, polyfill và hành vi splash/startup. |
| `src/core/` | Game manager, state machine, âm thanh, localization, helper tài nguyên. |
| `src/domain/models/` | Model có mặt trong save như company, game, character và notification. |
| `src/domain/simulation/` | Hệ thống mô phỏng tuần/gameplay như sales, reviews, media và achievements. |
| `src/domain/content/` | Catalog tĩnh: topics, platforms, research, training, decisions. |
| `src/presentation/ui/` | UI DOM/dialog/menu/sidebar. |
| `game/tag-ui/Code/`, `game/tag-ui/css/`, `game/tag-ui/Img/SVG/` | Thành phần giao diện TAG, CSS và icon SVG dùng trong game. |
| `src/presentation/visuals/` | Class visual Canvas/EaselJS, overlay và dữ liệu sprite sheet. |
| `src/persistence/` | Save data, converter, migrator và serializer. |
| `src/platform/` | Tích hợp runtime và guard Android/WebView. |
| `src/runtime/` | Cầu nối giữa export ESM và API classic script mà TAG và mod sử dụng. |
| `src/framework/` | Mã hỗ trợ dùng chung. |

`build/parts.json` quy định thứ tự khởi tạo runtime. Import tĩnh đi từ module đang nạp đến module đã khởi tạo ở trước trong danh sách. Core tra phụ thuộc vòng qua cầu nối ở thời điểm dùng để giữ trình tự startup cũ.

## Hợp Đồng Phát Triển

Dự án hiện phát triển trực tiếp trên core trong `src/`. Test mới mô tả hành vi core/runtime mong muốn, kèm ràng buộc tương thích save, mod API và public globals. Source active là runtime local-only: Steam, Greenworks, Steam Cloud và Workshop không phải đường chạy hiện tại.

UI tính năng mới dùng thành phần TAG tích hợp trong core. Xem [quy trình thiết kế UI và icon SVG](DEVELOPMENT_WORKFLOW.md#khi-thêm-hoặc-sửa-giao-diện-tag) và [cách kiểm tra UI trên game web](QUICK_TEST.md#kiểm-thử-giao-diện-tag-trên-web).

Khi thay đổi một bề mặt tương thích, cần có migration/default handling và test:

- tên property được lưu trong save
- key output của serializer
- DataStore keys
- chuỗi localization và content ID
- public global mà mod đang dùng
- runtime API dùng chung giữa desktop và Android WebView

## Payload Game

`game/` chứa payload runtime cần để phát triển: HTML, CSS, JS libraries, images, audio, animation assets, i18n và local mod API.

Runtime data bị ignore:

- `game/temp/`
- runtime binaries sinh ra dưới `game/`

Mặc định dùng `npm run dev:game` để chạy trực tiếp từ repo; lệnh này tự chuẩn bị NW.js SDK từ package `nw`. `npm run setup:dev-runtime` chỉ dùng khi cần copy runtime SDK vào `game/` dưới dạng file local ignored, còn `npm run export:game` chỉ dùng khi cần copy payload sang thư mục game cha.

## Payload Android

`tools/build-mobile.mjs` build payload WebView vào `build/mobile-www/`, tắt các đường chạy chỉ dành cho desktop, thêm bridge input Android và giữ `AndroidModBridge` để đọc mod ngoài app khi có quyền. Sau đó Capacitor sync copy payload này vào Android assets.

Android data bị ignore:

- `build/mobile-www/`
- `android/local.properties`
- `android/.gradle/`
- `android/build/`
- `android/app/build/`
- `android/app/src/main/assets/public/`

## Kiểm Tra

Kiểm tra mặc định:

```powershell
npm run verify
git diff --check
```

Kiểm tra APK:

```powershell
npm run apk:debug
```

Smoke test runtime thật vẫn cần mở desktop game hoặc cài APK lên thiết bị/emulator.
