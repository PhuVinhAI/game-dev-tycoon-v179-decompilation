# Development Workflow

Trạng thái hiện tại: core đã split/refactor xong, Layer 2 parity đã đủ cho phạm vi Node-safe, và repo đã chứa payload game trong `game/`.

## Vòng lặp làm tính năng

1. Sửa source trong `src/`.
2. Nếu thêm file source mới, thêm path đúng thứ tự vào `build/parts.json`.
3. Nếu thêm asset, đặt vào `game/images`, `game/audio`, `game/animations`, `game/css`, hoặc thư mục payload tương ứng.
4. Chạy verify:

```powershell
npm test
node build.mjs --no-deploy
npm run validate-assets
node --check game\compressed\codeNw.js
node tools\check-free-vars.mjs
```

5. Khi cần chạy bằng bản game thật:

```powershell
npm run export:game
```

Sau đó mở `GameDevTycoon.exe` hoặc `nw.exe` ở thư mục game cha.

## Quy tắc source

- Build hiện tại vẫn là legacy global bundle; không cần ESM.
- `build/parts.json` là nguồn duy nhất cho thứ tự load.
- Không đổi tên global/API public nếu chưa kiểm tra mod/save game.
- Key save game, key localization, DataStore key và string gameplay phải giữ ổn định.
- Thêm tính năng mới qua namespace/layer hiện có trước khi tạo global mới.

## Khi thêm module mới

- Content: `src/domain/content/`
- Logic mô phỏng: `src/domain/simulation/`
- Model/save: `src/domain/models/` hoặc `src/persistence/`
- UI: `src/presentation/ui/`
- Visual/canvas: `src/presentation/visuals/`
- Platform/native: `src/platform/`

## Khi export

`npm run export:game` copy payload từ `game/` sang thư mục game cha, nhưng không thay runtime binary như `nw.exe`, `GameDevTycoon.exe`, DLL NW, temp, ugc hoặc userdata.
