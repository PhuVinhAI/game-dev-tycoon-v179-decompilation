# Hướng Dẫn Mod

Tài liệu này chỉ nói ở mức nguyên tắc cho mod thường nhóm 2. Không liệt kê hook
cụ thể, không chỉ tên hàm cụ thể, không ghi công thức hay quy trình can thiệp
chi tiết. Muốn làm thật thì đọc `src/`.

## Nguyên Tắc

- Ship bằng mod thường của game.
- Dùng API/mod bridge gốc khi đủ dùng.
- Patch runtime sau khi core đã load.
- Giữ dữ liệu của mod trong vùng riêng.
- Không đổi save format gốc nếu không hiểu rõ hậu quả.
- Không xem sửa core là workflow mod chính.

## Cách Sạch

Patch sạch nghĩa là chạm ít nhất có thể, giữ side effect gốc khi còn cần, và để
patch dễ đọc, dễ tháo, dễ kiểm tra lại sau này.

Đây là hướng nên thử trước vì ít phụ thuộc vào hình dạng nội bộ của core.

## Cách Bẩn Khi Cần

Khi không có bề mặt sạch đủ sâu, vẫn có thể dùng mod thường nhưng patch bẩn hơn:
can thiệp rộng hơn, tự dựng lại state, hoặc tự điều phối lại một phần flow sau
khi core đã chạy.

Không ghi ví dụ cụ thể ở đây. Cách bẩn luôn phụ thuộc vào tình trạng core tại
đúng chỗ đang sửa, nên phải đọc source và tự đánh giá rủi ro.

## UI Và Tooling

Dùng UI/runtime có sẵn của game khi sửa workflow gốc. Với panel độc lập do mod
tự sở hữu, có thể dùng tool hiện đại miễn là không làm rò style hoặc dependency
vào UI vanilla.

TypeScript dùng để viết được, nhưng thứ đưa vào game nên là JavaScript browser
đã bundle.

## Triển Khai

```powershell
npm run mods:deploy
npm run mods:deploy -- gdtx-runtime
npm run mods:run
```

Sau khi bật mod trong UI Mods của game, restart game để loader đọc lại danh sách
mod.

## Đọc Core

Docs không thay cho source. Khi cần biết phải patch gì, đọc `src/` theo tên file,
comment, và thứ tự trong `build/parts.json`.
