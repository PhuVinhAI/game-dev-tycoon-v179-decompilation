# Hướng dẫn kiểm thử trực tiếp

Dùng ván thử khi cần chuẩn bị dữ liệu, mở khóa nội dung hoặc tăng tốc gameplay.

## Kiểm thử giao diện TAG trên web

1. Khởi động [bản web theo README](../README.md#cài-đặt-và-chạy). Đến màn bằng luồng chơi thật hoặc qua [QuickTest](#mod-quicktest).
2. Thử chế độ sáng và tối ở `1024 × 768` và kiểm tra thêm cửa sổ rộng hơn khi đổi bố cục. Rà chữ tiếng Việt, icon ở kích thước thật, vùng cuộn, danh sách con và vị trí nút xác nhận.
3. Thử thao tác chính, đường thoát và các trạng thái có trong màn như đang chọn, trống, khóa hoặc dữ liệu không hợp lệ. Kiểm tra nút và ô chọn bằng bàn phím. Nếu màn có dữ liệu lưu, tải lại để đối chiếu trạng thái.
4. Xem lỗi JavaScript và yêu cầu tải tài nguyên trong Console và Network. Khi bàn giao, ghi màn, kích thước cửa sổ, chế độ sáng/tối và thao tác đã thử.

## Kiểm tra bản Windows

Mở [game bằng NW.js](DEVELOPMENT_WORKFLOW.md#chạy-và-xuất-payload-windows). Xác nhận menu TAG xuất hiện sau splash. Tạo ván mới, vào garage, phát triển một game nhỏ và cho thời gian chạy vài tuần. Lưu rồi tải lại ván. Khi sửa bộ nạp mod, thử thêm luồng bật mod và khởi động lại.

## Phím tắt kiểm thử

`src/boot/game-flags.js` hiện đặt `ghg6: true`. Cờ này bật các phím `5`, `S`, `L` và `R`. Khi đang nhập trong ô `input`, game bỏ qua các phím tắt. Phím mũi tên dùng khi đã đóng hộp thoại.

| Phím | Tác dụng |
| --- | --- |
| Phím dấu huyền (`` ` ``) | Tạm dừng hoặc tiếp tục. |
| `1`, `2`, `3`, `4` | Chọn lần lượt tốc độ 0,5×, 1×, 2,5× và 10×. |
| `5` | Chạy ở tốc độ 100×. |
| `S`, `L` | Lưu hoặc tải ô tự động. |
| `R` | Lưu ô tự động rồi tải lại. |
| `←`, `→` | Cuộn giữa các khu vực văn phòng. |

Sau khi sửa cờ, build lại [nền tảng cần kiểm tra](DEVELOPMENT_WORKFLOW.md#build-theo-nền-tảng).

## Mod QuickTest

- **Web.** Chạy `npm run web -- --quick-test` và mở [phiên web QuickTest](http://127.0.0.1:4180/). Cổng mặc định 4180 có vùng lưu riêng so với cổng 4179. Có thể đổi cổng bằng `--port <cổng>`.
- **Windows.** Trong menu **Mods**, bật **Tech Industry Tycoon Mod API** (`techtycoon-modAPI`) và **Dev Mod (Core)** (`techtycoon-quickTest`), rồi khởi động lại game.

Trong ván thử, bấm vào văn phòng hoặc nhân viên để mở menu thao tác, rồi chọn **Dev Mod…**.

| Màn | Thao tác trong QuickTest |
| --- | --- |
| Máy trạm | Mở bảng máy trạm của người sáng lập. |
| Khái niệm game | Mở luồng tạo game để thử tên, chủ đề, thể loại và nền tảng. |
| Giai đoạn 4 | Tạo engine đầy đủ và một dự án thử. Chọn **Thoát màn thử** để bỏ dự án, hoặc xác nhận để tiếp tục. |
| Cấu hình phát hành | Tạo dự án sẵn sàng phát hành để thử phát hành ngay, đặt lịch hoặc quay về màn tổng kết. |
| Hợp đồng doanh nghiệp | Mở khóa loại hợp đồng doanh nghiệp và mở màn nhận hợp đồng. |

Thoát màn Giai đoạn 4 chỉ bỏ dự án thử. Engine và nghiên cứu đã mở vẫn thuộc ván thử. Thao tác đặt lịch hoặc phát hành đi qua cơ chế lưu của game.

### Chỉnh QuickTest để debug

Sửa trực tiếp [`game/mods/techtycoon-quickTest/main.js`](../game/mods/techtycoon-quickTest/main.js). Windows và máy chủ web QuickTest dùng cùng tệp này.

1. Trong nhóm `screens` của `ensureDialog()`, dùng `addScreenButton` với ID riêng và hàm nhận `company`. Đặt tham số cuối thành `true` khi màn chỉ được mở lúc công ty đang rảnh.
2. Chuẩn bị dữ liệu thử cần thiết rồi gọi điểm vào UI thật. Khi thêm nhãn `.localize(...)`, cập nhật bản dịch tiếng Việt và giữ đúng khóa kèm ghi chú theo [quy tắc repo](../AGENTS.md).
3. Riêng thay đổi trong `main.js` có thể thử bằng cách tải lại phiên web đang chạy hoặc mở Windows bằng `npm run dev:game:no-build`. Khi sửa core, TAG hoặc bản dịch, build lại payload của nền tảng đang thử.
4. Bấm nút vừa sửa và thử thao tác chính cùng đường thoát. Nếu nút tạo dự án, thử bấm khi đã có dự án để kiểm tra điều kiện chặn.

## APK

1. Kiểm tra WebView và tạo APK theo [hướng dẫn build Android](DEVELOPMENT_WORKFLOW.md#build-apk-android), rồi cài lên thiết bị hoặc giả lập.
2. Mở app theo chiều ngang. Kiểm tra menu TAG, thao tác chạm, nhập tên qua hộp thoại native, lưu và tải lại ván.
3. Khi sửa mod Android, cấp quyền quản lý tệp và kiểm tra bộ nạp với [thư mục mod ngoài ứng dụng](BRANDING.md#tên-và-định-danh). Dùng DevTools của WebView để xem lỗi khởi động hoặc lỗi script.

## Trở lại chế độ chơi

Trên web, dùng `npm run web`. Trên Windows, tắt **Dev Mod (Core)** trong **Mods** rồi khởi động lại game. Đặt `ghg6: false` và build lại nếu muốn bỏ các phím debug.
