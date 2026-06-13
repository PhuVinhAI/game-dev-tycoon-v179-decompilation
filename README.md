# tech-industry-tycoon-core

Workspace phát triển core Tech Industry Tycoon v1.7.9.

Repo này chứa:

- `src/`: source core đang được phát triển trực tiếp.
- `build/parts.json`: thứ tự ghép file duy nhất cho bundle runtime.
- `game/`: payload web/assets/libs/mod API dùng để phát triển và chạy game.
- `android/`: project Android Capacitor để build APK.
- `game/i18n/languages/`: source bản dịch tách theo ngôn ngữ; build lại thành `game/i18n/languages.js`.
- `tests/`: test core/behavior/unit chạy trong Node/Vitest.

Repo này không track runtime binary sinh ra dưới `game/` như `nw.exe`, DLL NW hoặc temp runtime.

Quy tắc ghi tài liệu: mọi nội dung tiếng Việt mới phải viết có dấu và lưu UTF-8.

## Khởi Chạy Nhanh

```powershell
npm install
npm test
node build.mjs --no-deploy
npm run validate-assets
```

Kết quả build:

```text
game/compressed/codeNw.js
```

Khi cần chạy desktop local bằng NW.js SDK:

```powershell
npm run dev:game
```

`dev:game` tự chuẩn bị NW.js SDK 0.112 từ package `nw`, build payload trong repo và mặc định mở DevTools gắn trong cửa sổ game qua `http://127.0.0.1:9222`. Chỉ chạy `npm run setup:dev-runtime` khi cần copy runtime SDK thành file local ignored dưới `game/`.

Tuỳ chọn debug thường dùng:

```powershell
npm run dev:game -- --no-devtools
npm run dev:game -- --no-open-devtools
npm run dev:game -- --debug-port 9333
```

## Web Tĩnh

Chạy bản web tĩnh không mod đọc thư mục:

```powershell
npm run web
```

Mặc định mở tại:

```text
http://127.0.0.1:4179/
```

Đổi cổng:

```powershell
npm run web -- --port 4200
```

Kết quả web nằm trong `build/web/` và bị ignore.

## Android APK

Build APK debug:

```powershell
npm run apk:debug
```

Kết quả:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Payload Android được sinh từ `game/` vào `build/mobile-www/`, sau đó sync vào Capacitor. Các output sinh ra, `android/local.properties` và assets sync trong `android/app/src/main/assets/public/` đều bị ignore.

Bản APK hiện tại chạy WebView Android, save dùng storage của WebView và có `AndroidModBridge` để đọc mod từ `/sdcard/Tech Industry Tycoon/mods` khi app có quyền quản lý tệp.

## Lệnh

| Lệnh | Mục đích |
|---|---|
| `npm run build` | Build `src/` vào `game/compressed/codeNw.js` và deploy `dev-mods/*` vào `game/mods/`. |
| `node build.mjs --no-deploy` | Build bundle nhưng không deploy dev mods. |
| `npm run web` | Build và serve bản web tĩnh tại `http://127.0.0.1:4179/`. |
| `npm run build:web` | Build payload web tĩnh vào `build/web/`. |
| `npm run build:mobile` | Build payload WebView vào `build/mobile-www/`. |
| `npm run mobile:sync` | Build payload mobile và sync Android Capacitor. |
| `npm run apk:debug` | Build APK debug. |
| `npm run setup:dev-runtime` | Copy NW.js SDK vào `game/` dưới dạng runtime local ignored khi cần kiểm tra bản copy runtime. |
| `npm run dev:game` | Build, launch game trực tiếp từ `game/` bằng NW.js SDK và mở DevTools trong cửa sổ game. |
| `npm run dev:game:no-build` | Launch nhanh payload đã build, không build lại. |
| `npm run dev:game:wait` | Launch và giữ terminal chờ đến khi game đóng. |
| `npm run export:game` | Copy payload `game/` sang thư mục game cha, không thay runtime binary. |
| `npm run build:i18n` | Ghép các file trong `game/i18n/languages/` thành `game/i18n/languages.js`. |
| `npm test` | Chạy test core/behavior/unit hiện có. |
| `npm run validate-assets` | Kiểm tra asset referenced trong bundle có trong `game/`. |
| `npm run verify` | Chạy test, build, asset check, syntax check và free-var check. |

## Luồng Phát Triển

1. Sửa source trong `src/`.
2. Nếu thêm file source mới, thêm path đúng vị trí vào `build/parts.json`.
3. Nếu thêm asset, đặt trong `game/images`, `game/audio`, `game/animations`, hoặc thư mục payload tương ứng.
4. Nếu thêm hoặc sửa bản dịch, sửa `game/i18n/languages/<code>.js`, cập nhật `game/i18n/languages/manifest.json` nếu thêm ngôn ngữ mới, rồi chạy `npm run build:i18n`.
5. Với thay đổi hành vi mới, viết test theo hợp đồng core/runtime mong muốn.
6. Chạy `npm run verify`.
7. Chạy `npm run dev:game` để smoke test trực tiếp từ repo, hoặc `npm run apk:debug` để kiểm tra APK.

Chi tiết: [docs/DEVELOPMENT_WORKFLOW.md](docs/DEVELOPMENT_WORKFLOW.md)

Branding, định danh mới và prompt icon: [docs/BRANDING.md](docs/BRANDING.md)

## Bố Cục

```text
tech-industry-tycoon-core/
├── android/
├── build/parts.json
├── game/
│   ├── compressed/codeNw.js
│   ├── defaultBrowser.html
│   ├── images/, audio/, animations/, css/, libs/, js/, i18n/
│   ├── mods/
├── src/
│   ├── boot/
│   ├── core/
│   ├── domain/
│   ├── framework/
│   ├── persistence/
│   ├── platform/
│   └── presentation/
├── tests/
├── tools/
└── docs/
```

## Trạng Thái Hiện Tại

- Dự án đang phát triển trực tiếp trên core hiện tại.
- Test mới đặt trọng tâm vào hành vi core/runtime mong muốn.
- Runtime desktop chạy local bằng NW.js SDK và legacy global bundle.
- Runtime Android dùng Capacitor WebView.
- Source active là local-only: Steam, Greenworks, Steam Cloud và Workshop không còn là đường chạy runtime hiện tại.
- Khi đổi save format, DataStore key, localization key hoặc public global, cần có migration/default handling và test.
