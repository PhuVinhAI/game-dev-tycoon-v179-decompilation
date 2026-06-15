# gdt-core

Workspace đọc core Game Dev Tycoon v1.7.9 để viết mod thường nhóm 2.

Repo này không phải fork phát triển game. `src/` là bản core đã được tách file,
đặt tên, và comment để modder tự đọc runtime thật của game. Docs chỉ giữ định
hướng chung; mọi chi tiết hook, tên hàm, luồng UI, công thức, save field, và
quirk đều xem trực tiếp trong `src/`.

## Định Hướng

- Đường chính là mod thường nằm trong `mods/` của game.
- Mod load sau core và can thiệp phần runtime còn sống sau khi mod load.
- Ưu tiên patch sạch, nhỏ, dễ tháo.
- Khi patch sạch không đủ thì vẫn giữ dạng mod thường, nhưng dùng patch runtime
  bẩn hơn ở đúng điểm cần thiết.
- Không sửa core như đường mod mặc định.
- Không ghi từng mẹo can thiệp cụ thể vào docs; muốn biết thì đọc source.

## Làm Việc Với Repo

```powershell
npm install
npm run check
npm run reference:sync
npm run mods:deploy
npm run mods:run
npm run build -- --no-deploy
```

`mods-src/` là nơi đặt mod đang phát triển. `game-reference/` là bản copy nhỏ từ
game gốc để tra loader, API, CSS, thư viện và metadata khi cần đối chiếu.

`npm run build -- --no-deploy` chỉ dùng để kiểm tra source readable vẫn nối lại
được. Khi viết mod thường thì không cần thay core bundle.

## Tài Liệu

- [Kiến trúc](docs/ARCHITECTURE.md)
- [Hướng dẫn mod](docs/MODDING_GUIDE.md)
- [Điểm hook](docs/HOOK_POINTS.md)
