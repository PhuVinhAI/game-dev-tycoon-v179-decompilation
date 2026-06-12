# gdt-core

Workspace phát triển core Game Dev Tycoon v1.7.9 đã decompile/refactor.

Repo này chứa:

- `src/`: source core đã split theo layer.
- `build/parts.json`: thứ tự concat duy nhất cho legacy global bundle.
- `game/`: payload web/assets/libs/mod API dùng để phát triển.
- `game/i18n/languages/`: source bản dịch tách theo ngôn ngữ; build lại thành `game/i18n/languages.js`.
- `tests/`: parity/unit tests chạy trong Node/Vitest.

Repo này không chứa runtime binary của bản cài thật như `nw.exe`, `GameDevTycoon.exe`, DLL NW, temp, ugc hoặc userdata.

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
npm run export:game
```

Sau đó mở `GameDevTycoon.exe` hoặc `nw.exe` ở thư mục game cha.

## Commands

| Command | Purpose |
|---|---|
| `npm run build` | Build `src/` vào `game/compressed/codeNw.js` và deploy `dev-mods/*` vào `game/mods/`. |
| `node build.mjs --no-deploy` | Build bundle nhưng không deploy dev mods. |
| `npm run export:game` | Copy payload `game/` sang thư mục game cha, không thay runtime binary/userdata. |
| `npm run build:i18n` | Ghép các file trong `game/i18n/languages/` thành `game/i18n/languages.js`. |
| `npm test` | Chạy parity/unit tests. |
| `npm run validate-assets` | Kiểm tra asset referenced trong bundle có trong `game/`. |
| `npm run verify` | Chạy test, build, asset check, syntax check và free-var check. |
| `npm run beautify` | Regenerate `src/_monolith/beautified.js` từ snapshot gốc khi cần đối chiếu. |

## Development Flow

1. Sửa source trong `src/`.
2. Nếu thêm file source mới, thêm path đúng vị trí vào `build/parts.json`.
3. Nếu thêm asset, đặt trong `game/images`, `game/audio`, `game/animations`, hoặc thư mục payload tương ứng.
4. Nếu thêm hoặc sửa bản dịch, sửa `game/i18n/languages/<code>.js`, cập nhật `game/i18n/languages/manifest.json` nếu thêm ngôn ngữ mới, rồi chạy `npm run build:i18n`.
5. Chạy `npm run verify`.
6. Chạy `npm run export:game` nếu cần smoke test trong game thật.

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

- Layer 3 refactor/IIFE cleanup: done.
- Layer 2 automated parity: done for Node-safe scope.
- Runtime remains legacy NW.js/global script.
- New feature development should keep the global bundle contract unless runtime migration is deliberately reopened.
