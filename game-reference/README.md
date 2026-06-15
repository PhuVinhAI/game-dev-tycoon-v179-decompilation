# Tham Chiếu Runtime Game

Thư mục này được copy từ Game Dev Tycoon folder cha bằng:

```powershell
npm run reference:sync
```

Các phần hữu ích:

- `root/defaultBrowser.html` - entry runtime và thứ tự script load.
- `js/` - GDT bridge và mod loader gốc.
- `mods/gdt-modAPI/` - Mod API chính thức để tra cứu.
- `css/` - class UI vanilla để style modal/shop.
- `libs/` - thư viện có sẵn cho mod thường.
- `licenses/` - license của thư viện bundle.

Cố ý không copy:

- binary của game
- core bundle nén
- asset ảnh/audio/font/localization lớn

Lưu ý: các file bên trong `game-reference/` là bản copy tham chiếu từ game gốc
hoặc mod/API gốc, nên giữ nguyên nội dung upstream thay vì dịch/sửa.
