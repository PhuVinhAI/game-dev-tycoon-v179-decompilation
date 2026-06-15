# gdt-core

Workspace đọc core Game Dev Tycoon v1.7.9 để viết mod thường nhóm 2.

Repo này không phải fork phát triển game. `src/` là bản core đã được tách file,
đặt tên, và comment để modder đọc được runtime thật của game rồi viết mod trong
thư mục `mods/` như game hỗ trợ sẵn.

## Mục Tiêu Chính

Đường chính của repo là mod nhóm 2:

- mod nằm trong thư mục `mods/` của game;
- bật/tắt bằng UI Mods gốc của game;
- load sau `compressed/codeNw.js`, `js/GDT.js`, và `js/modSupport.js`;
- can thiệp runtime bằng cách patch global, prototype, hàm UI, DOM, canvas
  stage, save data, và state đang chạy.

Cách sạch là wrap các hàm/runtime surface đã expose. Nếu không đủ, vẫn giữ dạng
mod thường nhưng dùng patch bẩn hơn: thay hàm cha lớn hơn, dựng lại UI/state sau
khi core chạy, lưu shadow state trong save data của mod, hoặc ép flow liên quan
refresh/re-run.

## Repo Này Dùng Để

- Đọc source core đã đặt tên trong `src/`.
- Tìm điểm hook mà mod thường có thể patch.
- Viết mod trong `mods-src/` rồi deploy vào game bằng một lệnh.
- Tra loader, Mod API, CSS, libs gốc trong `game-reference/`.
- Kiểm tra source readable vẫn build được bằng `npm run build -- --no-deploy`.

## Repo Này Không Dùng Để

- Xem sửa core là đường mod mặc định.
- Tiếp tục checklist dịch ngược/refactor cũ.
- Đổi tên property public, save key, hoặc API gốc của game.
- Biến docs thành nơi ghi từng mẹo patch cụ thể. Muốn chi tiết thì đọc `src/`.

## Thứ Tự Load Runtime

```text
defaultBrowser.html
  -> compressed/codeNw.js
  -> js/GDT.js
  -> js/modSupport.js
  -> mod đã bật
```

Mod thường không sửa ngược được logic đã chạy xong trong quá khứ, trừ khi nó tự
dựng lại hoặc chạy lại state/flow liên quan. Với mọi thứ người chơi gặp sau khi
mod load, phạm vi can thiệp là rất sâu.

## Lệnh Hay Dùng

```powershell
npm install
npm run check
npm run reference:sync
npm run mods:deploy
npm run mods:run
npm run build -- --no-deploy
```

`npm run reference:sync` copy các file loader/API/CSS/libs hữu ích từ thư mục
game cha vào `game-reference/`.

`npm run mods:deploy` copy toàn bộ mod trong `mods-src/*` vào `../mods/*` của
game. Dùng `npm run mods:deploy -- gdtx-runtime` để deploy một mod.

`npm run mods:run` deploy mod local rồi chạy `GameDevTycoon.exe` ở thư mục game
cha.

`npm run build -- --no-deploy` chỉ dùng để kiểm tra source readable vẫn nối lại
được; khi viết mod thường thì không cần thay core bundle.

## Bố Cục Source

```text
src/
  boot/                    flags, polyfills, splash
  core/                    GameManager, state, sound, resources
  domain/
    models/                Company, Game, Character, Notification
    simulation/            General, Reviews, Sales, Missions, Knowledge
    content/               Topics, Platforms, Research, Training, Decisions
  persistence/             DataStore, save data, migrator, serializers
  platform/                Steam, Greenworks, Windows integration
  presentation/
    ui/                    dialog, menu, staff, màn phát triển game
    visuals/               canvas, văn phòng, nhân vật, điểm, overlay
  framework/               helper nhỏ cho extension
```

Thư mục phụ:

```text
game-reference/            bản copy loader/Mod API/CSS/libs để tra cứu
mods-src/                  workspace mod thường, deploy bằng một lệnh
```

## Tài Liệu

- [Kiến trúc](docs/ARCHITECTURE.md)
- [Hướng dẫn mod](docs/MODDING_GUIDE.md)
- [Điểm hook](docs/HOOK_POINTS.md)
