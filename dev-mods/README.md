# Dev Mods

Mods trong thư mục này **không** là một phần bắt buộc của game bundle. Chúng được copy vào `game/mods/` mỗi lần chạy `npm run build`.

## techtycoon-quickTest

Công cụ hỗ trợ smoke test core hiện tại. Cần bật **techtycoon-modAPI** trong game.

Sau `npm run build`:

1. Mở game → Mods
2. Bật **Tech Industry Tycoon Mod API** + **Quick Test (Dev)**
3. Restart một lần

Bỏ qua bước bật mod nếu chỉ dùng debug keyboard (`ghg6` trong `src/boot/game-flags.js`).
