# Thương Hiệu Và Ghi Công

## Tên Và Định Danh

| Thành phần | Định danh đang dùng |
|---|---|
| Game | Tech Industry Tycoon |
| Android và Capacitor | `com.phuvinhai.techindustrytycoon` |
| Global API mod | `TechTycoon` |
| Gói API mod cục bộ | `techtycoon-modAPI` |
| Dev Mod (Core) | `techtycoon-quickTest` |
| Thư mục mod ngoài app Android | `/sdcard/Tech Industry Tycoon/mods` |

## Icon Ứng Dụng Và Icon Trong Game

- Icon ứng dụng Windows và favicon web lấy từ [`game/package.png`](../game/package.png). Tài nguyên launcher Android nằm trong [`android/app/src/main/res/`](../android/app/src/main/res/).
- Icon xuất hiện bên trong game đi theo [quy trình UI TAG](DEVELOPMENT_WORKFLOW.md#khi-thêm-hoặc-sửa-giao-diện-tag), dùng SVG tự viết hoặc icon phù hợp đã có trong repo.

## Nguồn Và Ghi Công

- [`game/readme.txt`](../game/readme.txt), [`game/_EULA.rtf`](../game/_EULA.rtf) và [`game/licenses/`](../game/licenses/) lưu các thông báo và giấy phép đi kèm payload gốc.
- [`game/changelog.txt`](../game/changelog.txt) ghi lịch sử các bản phát hành gốc. Xem [luồng gameplay](GAME_FEATURE_FLOW.md) để hiểu bản core đang phát triển trong repo này.
- Giao diện TAG của Bellwood Studios có mã nguồn trong [`src/presentation/tag/`](../src/presentation/tag/) và tài nguyên trong [`game/tag-ui/`](../game/tag-ui/). Giữ thông tin ghi công khi thay hoặc di chuyển tài nguyên.
