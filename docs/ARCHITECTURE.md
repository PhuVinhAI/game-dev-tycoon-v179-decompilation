# Kiến trúc

## Runtime và bundle

Core trong `src/` và giao diện TAG trong `src/presentation/tag/` dùng ESM. `build.mjs` đóng gói chúng thành hai script thường `compressed/codeNw.js` và `compressed/tagUi.js` cho mỗi nền tảng. Mỗi đầu ra có bộ bundle và bản dịch riêng. Xem [mục tiêu và thư mục build](DEVELOPMENT_WORKFLOW.md#build-theo-nền-tảng).

TAG dựng giao diện dựa trên jQuery và jQuery UI. Phần văn phòng và các hiệu ứng canvas dùng EaselJS. Âm thanh và tải tài nguyên dùng SoundJS và PreloadJS. `game/defaultBrowser.html` chứa mẫu giao diện dùng chung. Xem [bản đồ runtime](RUNTIME_SOURCE_MAP.md) để tra thứ tự nạp và nơi công bố các API.

## Khác biệt theo nền tảng

| Nền tảng | Môi trường chạy | Tích hợp đặc thù |
| --- | --- | --- |
| Windows | NW.js, manifest `game/package.json` | Bộ nạp đọc `game/mods/` trong repo qua adapter NW.js. |
| Web | Trang tĩnh qua HTTP | Chạy qua API trình duyệt. QuickTest được máy chủ phát triển chèn khi bật chế độ thử. |
| Android | Capacitor, cấu hình `capacitor.config.json` | `AndroidInputBridge` mở ô nhập native. `AndroidModBridge` đọc mod ngoài ứng dụng khi có quyền quản lý tệp. |

Bản web và APK sinh `index.html` từ mẫu HTML chung và thêm cấu hình hiển thị tương ứng. Capacitor chép đầu ra Android vào assets của dự án native. `src/platform/runtime-env.js` và `src/core/platform-shim.js` nhận diện môi trường để core chọn đường chạy đúng.

## Bố cục mã nguồn

| Đường dẫn | Vai trò |
| --- | --- |
| `src/boot/`, `src/core/` | Khởi động, vòng đời ván chơi, âm thanh, bản dịch và tải tài nguyên. |
| `src/domain/content/`, `src/domain/models/`, `src/domain/simulation/` | Danh mục, mô hình và mô phỏng gameplay. |
| `src/persistence/` | Kho dữ liệu, định dạng bản lưu và chuyển đổi dữ liệu cũ. |
| `src/presentation/ui/`, `src/presentation/visuals/` | Luồng hộp thoại, HUD và đồ họa canvas của core. |
| `src/presentation/tag/` | Điểm vào, hàm dùng chung và các màn giao diện TAG. |
| `game/tag-ui/` | CSS, SVG, ảnh, thư viện biểu đồ và dữ liệu bản dịch TAG. |
| `src/platform/`, `src/runtime/`, `src/mobile/` | Adapter nền tảng, cầu nối API và tài nguyên riêng của WebView. |
| `src/framework/` | Điểm đăng ký tính năng mở rộng của core. |
| `game/js/`, `game/mods/` | Bộ nạp, kho dữ liệu mod và các mod chạy theo API script thường. |
| `game/i18n/languages/`, `tests/` | Mã nguồn bản dịch và kiểm thử hành vi core/runtime. |

## Tương thích bản lưu và mod

`DataStore` lưu thiết lập và ô lưu trong vùng lưu trữ cục bộ của từng runtime. TAG dùng khóa `TAGMod` để đọc và ghi dữ liệu giao diện tương thích với các bản lưu cũ. Khi sửa serializer, content ID hoặc API công khai, kiểm tra luồng đọc dữ liệu cũ và các mod sử dụng API đó. Xem [quy tắc sửa runtime](../AGENTS.md) và [cách kiểm thử trên từng nền tảng](QUICK_TEST.md).
