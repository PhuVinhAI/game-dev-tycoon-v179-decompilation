# Điểm Hook

Trang này không cố liệt kê mọi hook. Source readable trong `src/` mới là bản đồ
chính. Dùng trang này để biết nên đọc vùng nào.

## Chọn Hook

Bắt đầu từ owner của hành vi:

| Mục tiêu | Đọc |
| --- | --- |
| staff work, sinh điểm, research, training | `src/domain/models/character.js` |
| chuyển state, save/load, release flow | `src/core/game-manager.js` |
| review score, sales, mô phỏng tuần | `src/domain/simulation/` |
| topics, platforms, research, training, decisions | `src/domain/content/` |
| dialog, button, staff screen, feature picker | `src/presentation/ui/` |
| scene văn phòng, máy tính, worker, overlay, hiệu ứng điểm | `src/presentation/visuals/` |
| chuyển đổi/migrate save | `src/persistence/` |

Patch owner nhỏ nhất còn giữ đủ side effect cần dùng. Nếu local/private behavior
không expose, đi lên một tầng và patch owner lớn hơn.

## Sạch Trước

Hook nhóm 2 sạch thường theo kiểu:

- wrap hàm export;
- gọi hàm gốc nếu cần side effect;
- thêm/sửa state sau khi kết quả gốc đã có;
- rebuild UI/visual qua owner của nó;
- lưu state mod trong key riêng.

Cách này nên thử trước vì ít phụ thuộc vào hình dạng nội bộ của core.

## Bẩn Khi Cần

Nếu hook sạch không đủ, fallback vẫn là mod thường, chỉ ít lịch sự hơn:

- thay hàm export lớn hơn;
- dựng lại dialog, stage, card, hoặc button sau khi code gốc chạy;
- duplicate một phần logic nội bộ trong mod;
- refresh hoặc chạy lại flow runtime liên quan;
- patch trực tiếp DOM/canvas/runtime object đang sống.

Chỉ làm ở nơi cần và cô lập patch. Patch càng dựa vào chi tiết nội bộ thì càng
phải kiểm tra lại với `src/` và version game đang chạy.

## Ranh Giới Thực Tế

Mod thường can thiệp được hành vi tương lai sau khi nó load. Nó không sửa được
side effect đã xảy ra trong quá khứ nếu không tự rebuild hoặc re-run state liên
quan. Local trong closure không expose thì không gán trực tiếp được; patch owner
export hoặc tạo lại state mà local đó sinh ra.

## Triển Khai

Tạo mod trong `mods-src/` rồi deploy:

```powershell
npm run mods:deploy
```

Lệnh này copy sang `mods/` của game cha. Sau khi bật mod trong UI Mods của game,
restart game để `modSupport.js` load mod.
