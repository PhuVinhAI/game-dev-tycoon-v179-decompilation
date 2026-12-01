# Tech Industry Tycoon

Dự án phát triển Tech Industry Tycoon v1.7.9 cho web, Windows và Android. Game chạy cục bộ và mở thẳng vào giao diện TAG của Bellwood Studios.

## Cài đặt và chạy

Từ thư mục repo, dùng Node.js 22 trở lên và chạy `npm install`.

| Nền tảng | Lệnh | Kết quả |
| --- | --- | --- |
| Web | `npm run web` | Mở [bản web cục bộ](http://127.0.0.1:4179/). |
| Windows | `npm run dev:game` | Build và mở game bằng NW.js SDK. |
| Android | `npm run apk:debug` | Tạo APK debug để cài lên thiết bị hoặc giả lập. Xem [yêu cầu và đường dẫn APK](docs/DEVELOPMENT_WORKFLOW.md#build-apk-android). |

Chạy `npm run verify` trước khi bàn giao thay đổi. Với giao diện, làm thêm [kiểm thử TAG trên web](docs/QUICK_TEST.md#kiểm-thử-giao-diện-tag-trên-web).

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Quy tắc repo](AGENTS.md) | Quy tắc chỉnh mã nguồn, bản dịch và giao diện TAG. |
| [Quy trình phát triển](docs/DEVELOPMENT_WORKFLOW.md) | Lệnh, mục tiêu và đầu ra của từng bản build. |
| [Kiến trúc](docs/ARCHITECTURE.md) | Bố cục repo, cấu trúc bundle và khác biệt giữa các nền tảng. |
| [Bản đồ runtime](docs/RUNTIME_SOURCE_MAP.md) | Điểm vào, thứ tự nạp, API dùng chung và phụ thuộc tra lúc chạy. |
| [Kiểm tra nhanh](docs/QUICK_TEST.md) | Các luồng kiểm thử trực tiếp và cách dùng QuickTest. |
| [Luồng gameplay](docs/GAME_FEATURE_FLOW.md) | Tính năng theo tiến trình người chơi. |
| [Thương hiệu và ghi công](docs/BRANDING.md) | Định danh ứng dụng, icon và nguồn tài nguyên. |
