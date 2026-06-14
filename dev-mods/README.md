# Dev Mods

Mods trong thư mục này **không** là một phần bắt buộc của game bundle. Chúng được copy vào `game/mods/` mỗi lần chạy `npm run build`.

## techtycoon-quickTest / Dev Mod

Công cụ hỗ trợ dev core hiện tại. Cần bật **techtycoon-modAPI** trong game.

Sau `npm run build`:

1. Mở game → Mods
2. Bật **Tech Industry Tycoon Mod API** + **Dev Mod (Core)**
3. Restart một lần

Mod này thêm mục **Dev Mod...** vào action menu khi bấm trong game. Dialog dev có nút mở khóa toàn bộ nội dung và tạo engine đầy đủ. Mod không tự cấp tiền và không tự đổi tốc độ game khi new/load save.

Bỏ qua bước bật mod nếu chỉ dùng debug keyboard (`ghg6` trong `src/boot/game-flags.js`).
