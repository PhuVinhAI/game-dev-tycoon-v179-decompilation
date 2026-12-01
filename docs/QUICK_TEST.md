# Hướng Dẫn Kiểm Tra Nhanh

Hướng dẫn này dùng để smoke test runtime thật cho core hiện tại. Smoke test không thay thế test tự động.

## Kiểm Thử Giao Diện TAG Trên Web

1. Chạy `npm run web` và mở [bản game web cục bộ](http://127.0.0.1:4179/). Dùng một phiên trình duyệt hoặc bản lưu thử riêng nếu cần thay đổi tiến trình.
2. Đến đúng màn bằng luồng game. Nếu cần mở nhanh một màn hoặc chuẩn bị dữ liệu thử, chạy `npm run web -- --quick-test` và chọn **Dev Mod…** trong menu thao tác. Xem [các lối có sẵn](#mod-quicktest).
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

File `src/boot/game-flags.js` có `ghg6: true` để bật phím tắt khi không mở hộp thoại.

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

## Mod QuickTest

**Web.** Chạy `npm run web -- --quick-test` và mở [phiên web QuickTest](http://127.0.0.1:4180/). Cổng mặc định 4180 có vùng lưu riêng so với web thường ở cổng 4179. Tạo hoặc tải một ván thử, bấm vào văn phòng hoặc nhân viên để mở menu thao tác, rồi chọn **Dev Mod…**. Nếu dùng cổng khác, thêm `--port <cổng>`.

**Windows.** Chạy `npm run dev:game`. Trong **Mods**, bật **Tech Industry Tycoon Mod API** (`techtycoon-modAPI`) và **Dev Mod (Core)** (`techtycoon-quickTest`), rồi khởi động lại game. Vào ván thử và chọn **Dev Mod…** trong menu thao tác.

| Màn | Thao tác trong QuickTest |
| --- | --- |
| Máy trạm | Mở bảng máy trạm của người sáng lập. |
| Khái niệm game | Mở luồng tạo game để thử tên, chủ đề, thể loại và nền tảng. |
| Giai đoạn 4 | Tạo engine đầy đủ và một dự án thử. Chọn **Thoát màn thử** để bỏ dự án, hoặc xác nhận để đi tiếp theo luồng game. |
| Cấu hình phát hành | Tạo một dự án sẵn sàng phát hành. Có thể chọn lịch, phát hành ngay hoặc quay về màn tổng kết. |
| Hợp đồng doanh nghiệp | Mở khóa loại hợp đồng doanh nghiệp và mở màn nhận hợp đồng. |

Dùng bản lưu thử với các nút tạo dự án, mở khóa hoặc chuẩn bị dữ liệu. Thoát màn Giai đoạn 4 chỉ bỏ dự án thử. Engine và nghiên cứu đã mở vẫn thuộc bản lưu. Đặt lịch hoặc phát hành game sẽ đi qua cơ chế lưu của game.

### Chỉnh QuickTest Để Debug

Sửa trực tiếp [`game/mods/techtycoon-quickTest/main.js`](../game/mods/techtycoon-quickTest/main.js). Đây là mã Windows và web debug cùng nạp.

1. Tìm nhóm `screens` trong `ensureDialog()`. Sửa lối đang có hoặc thêm nút bằng `addScreenButton`, với ID riêng và hàm nhận `company`. Đặt tham số cuối thành `true` khi màn cần công ty đang rảnh, chẳng hạn khi lối thử phải tạo một dự án.
2. Trong hàm mở màn, chỉ chuẩn bị các dữ liệu thử cần thiết rồi gọi luồng UI thật. Nếu thêm nhãn dùng `.localize(...)`, thêm bản dịch vào `game/i18n/languages/vi.js` và chạy `npm run build:i18n`.
3. Sau khi sửa riêng `main.js`, tải lại trang web. Có thể dùng `npm run web -- --quick-test --no-build` nếu đã build web và payload core chưa đổi. Nếu sửa bản dịch hoặc core, chạy lại `npm run web -- --quick-test` để sinh payload mới. Trên Windows, đóng game rồi chạy `npm run dev:game:no-build` sau khi sửa riêng mod.
4. Bấm nút vừa sửa trong **Dev Mod…**. Kiểm tra màn mở đúng, thao tác chính và đường thoát. Nếu lối thử tạo dự án, mở lại khi đang phát triển một game để kiểm tra dự án hiện có được giữ nguyên.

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

Trên web, mở lại bằng `npm run web`. Trên Windows, tắt **Dev Mod (Core)** trong **Mods** rồi khởi động lại game. Nếu đã bật thêm phím debug, đặt lại `ghg6: false` trong `src/boot/game-flags.js` và build lại.
