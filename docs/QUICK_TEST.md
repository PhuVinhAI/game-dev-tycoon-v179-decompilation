# Hướng Dẫn Kiểm Tra Nhanh

Hướng dẫn này dùng để smoke test runtime thật cho core hiện tại. Smoke test không thay thế test tự động.

## Kiểm Thử Giao Diện TAG Trên Web

1. Chạy `npm run web` và mở [bản game web cục bộ](http://127.0.0.1:4179/). Dùng một phiên trình duyệt hoặc bản lưu thử riêng nếu cần thay đổi tiến trình.
2. Đến đúng màn bằng luồng game. Nếu nội dung chưa mở khóa, dùng QuickTest trên desktop hoặc chuẩn bị trạng thái thử trong phiên web cục bộ rồi mở màn bằng hàm UI thật. Web tĩnh tắt cơ chế nạp mod từ thư mục nên không có nút **Mods**. Khi cần dùng mã QuickTest trên web, chỉ nạp mã nguồn trong phiên debug cục bộ sau khi game sẵn sàng.
3. Rà màn ở cả chế độ sáng và tối. Thử ở `1024 × 768` và kiểm tra thêm cửa sổ rộng hơn khi thay đổi bố cục. Xem icon SVG ở kích thước thật, chữ tiếng Việt có dấu, ngắt dòng, khoảng cách với viền, vùng cuộn và nút xác nhận. Mở cả menu con hoặc danh sách chọn nếu có.
4. Thử thao tác chính, mở và đóng hộp thoại, cùng các trạng thái được chọn, trống, bị khóa hoặc không hợp lệ có trong tính năng. Kiểm tra bằng bàn phím với nút và ô chọn, bằng chạm nếu thay đổi nhắm tới Android. Nếu tính năng lưu dữ liệu, thử lưu và tải lại để kiểm tra trạng thái UI sau khi khôi phục.
5. Mở Console và Network để kiểm tra lỗi JavaScript hoặc tài nguyên UI tải thất bại. Chụp màn hình các trạng thái cần đối chiếu và ghi lại kích thước cửa sổ, chế độ sáng/tối và thao tác đã kiểm tra. Chạy `npm run verify` để kiểm tra thêm test core và tài nguyên.

## Kiểm Tra Bản Windows

Chạy trực tiếp bằng NW.js SDK trong repo.

```powershell
npm run dev:game
```

1. Mở game và xác nhận menu TAG xuất hiện sau splash.
2. Tạo ván mới, vào garage, phát triển một game nhỏ và cho thời gian chạy vài tuần.
3. Thử lưu và tải lại. Kiểm tra lỗi ở màn khởi động hoặc ở luồng vừa thay đổi.

## Debug Keyboard

File `src/boot/game-flags.js` có `ghg6: !0` — phím tắt khi **không** mở dialog:

| Phím | Tác dụng |
|------|----------|
| `` ` `` | Pause / unpause |
| `1` | Slow (0.5×) |
| `2` | Normal |
| `3` | Fast (2.5×) |
| `4` | Super-fast (10×) — cần ghg6 |
| `5` | Extra-fast (100×) — cần ghg6 |
| `S` | Quick save (auto slot) |
| `L` | Quick reload (auto slot) |
| `R` | Test save + reload |
| `←` `→` | Scroll office zones |

Sau khi sửa `src/boot/game-flags.js`: chạy lại `npm run dev:game`.

## Mod `techtycoon-quickTest` Tùy Chọn

Mã nguồn nằm trong `dev-mods/techtycoon-quickTest/`. Lệnh `npm run build` và `npm run deploy-mods` thay bản triển khai trong `game/mods/techtycoon-quickTest/` bằng mã nguồn. Sửa dev mod trong `dev-mods/`. Khi chỉ cần kiểm tra bundle, dùng `npm run verify` hoặc `node build.mjs --no-deploy` để giữ bản triển khai hiện có.

1. Main menu → **Mods**
2. Bật **Tech Industry Tycoon Mod API** (`techtycoon-modAPI`)
3. Bật **Dev Mod (Core)** (`techtycoon-quickTest`)
4. **Restart game** một lần
5. Trong ván thử, mở menu thao tác và chọn **Dev Mod...**

Dùng các nút trong mod để mở khóa mốc gameplay, nghiên cứu, chủ đề, nền tảng và phòng lab, hoặc tạo engine đầy đủ và nâng cấp máy trạm. Chọn đúng dữ liệu cần cho màn đang kiểm tra để giữ kịch bản thử dễ lặp lại.

## New Game Nhanh Nhất

1. `npm run dev:game`
2. New → đặt tên → Continue
3. Nhấn `5` (extra-fast) hoặc `4` (super-fast)
4. Nhấn `S` để save nhanh, `L` để test load

## APK

1. Chạy `npm run apk:debug`, rồi cài `android/app/build/outputs/apk/debug/app-debug.apk` lên thiết bị hoặc giả lập.
2. Mở app theo chiều ngang, kiểm tra menu TAG và các nút đặc thù của Android. Tạo ván mới, thử thao tác chạm rồi lưu và tải lại.
3. Nếu thay đổi liên quan mod Android, thử cấp quyền quản lý tệp và đọc mod ở `/sdcard/Tech Industry Tycoon/mods`.
4. Mở DevTools của WebView nếu cần xác định lỗi khởi động hoặc API chỉ có trên desktop.

## Tắt Debug Trước Khi Chơi Thật

Trong `src/boot/game-flags.js` đổi lại `ghg6: !1` và disable mod Quick Test.
