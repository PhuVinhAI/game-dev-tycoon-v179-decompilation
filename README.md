# gdt-core

Workspace phát triển core Game Dev Tycoon v1.7.9 đã decompile/refactor.

Repo này chứa:

- `src/`: source core đã split theo layer.
- `build/parts.json`: thứ tự concat duy nhất cho legacy global bundle.
- `game/`: payload web/assets/libs/mod API dùng để phát triển.
- `game/i18n/languages/`: source bản dịch tách theo ngôn ngữ; build lại thành `game/i18n/languages.js`.
- `tests/`: test core/behavior/unit chạy trong Node/Vitest; các test parity hiện có là lưới hồi quy lịch sử.

Repo này không chứa runtime binary của bản cài thật như `nw.exe`, `GameDevTycoon.exe`, DLL NW, temp, ugc hoặc userdata.

Quy tắc ghi tài liệu: mọi nội dung tiếng Việt mới phải viết có dấu và lưu UTF-8.

## Quick Start

```powershell
npm install
npm test
node build.mjs --no-deploy
npm run validate-assets
```

Build output:

```text
game/compressed/codeNw.js
```

Khi cần chạy bằng runtime game thật:

```powershell
npm run setup:dev-runtime
npm run dev:game
```

`setup:dev-runtime` copy runtime NW.js vào các file local ignored dưới `game/`. `dev:game` build và chạy payload trong repo trực tiếp.

## Commands

| Command | Purpose |
|---|---|
| `npm run build` | Build `src/` vào `game/compressed/codeNw.js` và deploy `dev-mods/*` vào `game/mods/`. |
| `node build.mjs --no-deploy` | Build bundle nhưng không deploy dev mods. |
| `npm run setup:dev-runtime` | Copy runtime NW.js vào `game/` để chạy dev trực tiếp từ repo. |
| `npm run dev:game` | Build và launch game trực tiếp từ `game/`. |
| `npm run dev:game:no-build` | Launch nhanh payload đã build, không build lại. |
| `npm run dev:game:wait` | Launch và giữ terminal chờ đến khi game đóng. |
| `npm run export:game` | Copy payload `game/` sang thư mục game cha, không thay runtime binary/userdata. |
| `npm run build:i18n` | Ghép các file trong `game/i18n/languages/` thành `game/i18n/languages.js`. |
| `npm test` | Chạy test core/behavior/unit và parity hồi quy hiện có. |
| `npm run validate-assets` | Kiểm tra asset referenced trong bundle có trong `game/`. |
| `npm run verify` | Chạy test, build, asset check, syntax check và free-var check. |
| `npm run beautify` | Regenerate `src/_monolith/beautified.js` từ snapshot gốc khi cần đối chiếu. |

## Development Flow

1. Sửa source trong `src/`.
2. Nếu thêm file source mới, thêm path đúng vị trí vào `build/parts.json`.
3. Nếu thêm asset, đặt trong `game/images`, `game/audio`, `game/animations`, hoặc thư mục payload tương ứng.
4. Nếu thêm hoặc sửa bản dịch, sửa `game/i18n/languages/<code>.js`, cập nhật `game/i18n/languages/manifest.json` nếu thêm ngôn ngữ mới, rồi chạy `npm run build:i18n`.
5. Với thay đổi hành vi mới, viết test theo hợp đồng core/runtime mong muốn; không cần buộc test mới phải so parity với monolith.
6. Chạy `npm run verify`.
7. Chạy `npm run dev:game` để smoke test trực tiếp từ repo, hoặc `npm run export:game` nếu cần đẩy payload sang thư mục game cha.

Chi tiết: [docs/DEVELOPMENT_WORKFLOW.md](docs/DEVELOPMENT_WORKFLOW.md)

## Layout

```text
gdt-core/
├── build/parts.json
├── game/
│   ├── compressed/codeNw.js
│   ├── defaultBrowser.html
│   ├── images/, audio/, animations/, css/, libs/, js/, i18n/
│   ├── mods/
│   └── steamIntegration/
├── src/
│   ├── boot/
│   ├── core/
│   ├── domain/
│   ├── framework/
│   ├── persistence/
│   ├── platform/
│   ├── presentation/
│   └── _monolith/
├── tests/
├── tools/
└── docs/
```

## Current Status

- Phase 4: đang mở để triển khai thêm tính năng/sửa hành vi trực tiếp trên core đã tách.
- Layer 3 refactor/IIFE cleanup: done.
- Layer 2 automated parity: done for Node-safe scope.
- Monolith snapshots chỉ còn là tham chiếu lịch sử/hồi quy khi cần khảo cổ hoặc khóa refactor trung tính.
- Test mới không bắt buộc đi theo monolith; ưu tiên hành vi mong muốn, tương thích save/mod và hợp đồng runtime hiện tại.
- Runtime remains legacy NW.js/global script.
- New feature development should keep the global bundle contract unless runtime migration is deliberately reopened.
