# Quy trình phát triển

1. Tìm mã cần sửa theo [bố cục mã nguồn](ARCHITECTURE.md#bố-cục-mã-nguồn) và [bản đồ runtime](RUNTIME_SOURCE_MAP.md). Đọc source và phụ thuộc liên quan trước khi chỉnh.
2. Khi thêm module core, khai báo đúng vị trí trong `build/parts.json`. Mã TAG đi qua `src/presentation/tag/index.js` và các import của nó. Khi đổi bản dịch, sửa pack trong `game/i18n/languages/` theo [quy tắc repo](../AGENTS.md).
3. Chạy `npm run verify` và `git diff --check`. Nếu thay đổi đường dẫn runtime, global công khai hoặc thứ tự nạp, chạy `npm run docs:runtime-map` rồi `npm run docs:runtime-map:check`.
4. Mở nền tảng bị ảnh hưởng và kiểm tra luồng thật theo [hướng dẫn kiểm thử](QUICK_TEST.md). Khi đổi UI, thực hiện thêm [quy trình giao diện TAG](#khi-thêm-hoặc-sửa-giao-diện-tag).

## Build theo nền tảng

| Nền tảng | Lệnh build | Đầu ra | Mục tiêu |
| --- | --- | --- | --- |
| Windows | `npm run build:desktop` hoặc `npm run build` | `game/` | NW.js SDK 0.121.0 với Chromium 158. |
| Web | `npm run build:web` | `build/web/` | `chrome158`. |
| Android | `npm run build:mobile` | `build/mobile-www/` | `chrome158` theo `android.minWebViewVersion` trong `capacitor.config.json`. |

Các lệnh trên sinh `compressed/codeNw.js`, `compressed/tagUi.js` và `i18n/languages.js` dưới thư mục đầu ra tương ứng. Bản web và Android tạo thêm `index.html`. Git theo dõi các bundle trong `game/`. Dùng bản build thường khi cập nhật chúng.

Thêm `-- --prod` vào lệnh build của nền tảng để thu gọn mã. `npm run build:prod` là lệnh tương ứng cho Windows. Mục tiêu trong `build.mjs` áp dụng cho cú pháp JavaScript. Kiểm tra API trình duyệt mới trên các môi trường chạy liên quan.

`npm run verify` chạy Vitest, build Windows, kiểm tra tài nguyên, cú pháp bundle và biến tự do. Dùng `npm run validate-assets` để chạy riêng bước rà đường dẫn tài nguyên từ bundle Windows. Khi sửa build hoặc tích hợp runtime của web hoặc Android, chạy thêm lệnh build tương ứng trong bảng.

### Chạy bản web tĩnh

`npm run web` build và phục vụ game tại [127.0.0.1:4179](http://127.0.0.1:4179/). Mở game qua HTTP để tài nguyên và vùng lưu trữ hoạt động. Dùng `-- --port 4200` để đổi cổng hoặc `-- --no-build` để phục vụ payload web đã có. Với phiên debug, xem [cách dùng QuickTest](QUICK_TEST.md#mod-quicktest).

### Chạy và xuất payload Windows

`npm run dev:game` build và chạy NW.js SDK từ package `nw`. Lệnh mặc định mở DevTools trong cửa sổ game và bật debug ở cổng `9222`. Dùng `-- --no-devtools` để tắt debug hoặc `-- --no-open-devtools` để giữ cổng debug và tự mở DevTools khi cần.

- `npm run dev:game:no-build` dùng payload Windows đã có.
- `npm run dev:game:wait` giữ terminal đến khi game đóng.
- `npm run setup:dev-runtime` chép NW.js SDK vào `game/` cho trường hợp cần chạy SDK từ thư mục đó.

Khi xuất sang thư mục game khác, chạy `npm run build:desktop` trước rồi chạy `npm run export:game -- --target "C:\Đường dẫn\Tech Industry Tycoon"` với đích thực tế. Lệnh chép payload và thay các thư mục tương ứng ở đích. Thư mục đích cần sẵn runtime NW.js tương thích. Khi bỏ `--target`, đích mặc định là thư mục cha của repo.

### Build APK Android

Dùng JDK 21 và Android SDK Platform 36. Có thể đặt `JAVA_HOME` và `ANDROID_HOME` trỏ tới bộ công cụ đã cài nếu terminal chưa nhận được chúng.

```powershell
npm run apk:debug
```

Lệnh build và đồng bộ payload qua `npm run mobile:sync`, sau đó chạy Gradle để tạo `android/app/build/outputs/apk/debug/app-debug.apk`. Trên thiết bị, game yêu cầu WebView 158 trở lên. Capacitor mở trang hướng dẫn cập nhật khi WebView thấp hơn ngưỡng cấu hình. Xem [các thao tác cần thử trên APK](QUICK_TEST.md#apk).

### Xuất mã để phân tích gameplay

Chạy `npm run export:gameplay` để tạo `GAMEPLAY_CODE.md` và `YEU_CAU_PHAN_TICH_GAMEPLAY.md` trong thư mục `tech-industry-tycoon-gameplay-ai` bên cạnh repo. Gửi cả hai tệp cùng một lượt. Tệp mã chứa mã nguồn gameplay trong các khối Markdown. Tệp yêu cầu phân tích nêu các nội dung cần đánh giá về cơ chế, cân bằng và đề xuất tính năng.

Dùng `npm run export:gameplay -- --out "C:\Đường dẫn\Bản xuất"` để chọn thư mục khác bên ngoài repo. Mỗi lần xuất cập nhật hai tệp cùng tên trong thư mục đích.

## Khi thêm hoặc sửa giao diện TAG

1. Mở một màn TAG có tác vụ tương tự để đối chiếu bố cục, khoảng cách, kích thước nút và trạng thái tương tác. Tái dùng thành phần phù hợp trong `src/presentation/tag/` và CSS trong `game/tag-ui/`.
2. Giữ nội dung chính và nút xác nhận dễ thấy khi nhãn dài hoặc danh sách có vùng cuộn. Dùng khoảng cách, nhãn, icon và màu trạng thái có ý nghĩa để phân nhóm. Tránh viền nhấn một bên chỉ để trang trí.
3. Tự viết SVG mới trong `game/tag-ui/Img/SVG/`. Chỉ dùng lại icon sẵn có khi ý nghĩa, nét vẽ, tỷ lệ và độ tương phản phù hợp trong cả chế độ sáng lẫn tối.
4. Thử đúng luồng người chơi và ghi lại kết quả theo [kiểm thử giao diện TAG trên web](QUICK_TEST.md#kiểm-thử-giao-diện-tag-trên-web).

## Khi thêm ngôn ngữ mới

1. Tạo `game/i18n/languages/<code>.js` và bắt đầu bằng `var Languages = Languages || {};`.
2. Gán pack chính theo dạng `Languages["<code>"] = { "values": [...] };`. Nếu có phần ghi công, dùng các khóa `<code>_moderators`, `<code>_topContributors`, `<code>_qualityAssurance` và `<code>_discussionLink`.
3. Thêm mã ngôn ngữ vào `game/i18n/languages/manifest.json` rồi chạy `npm run build:i18n` để sinh `game/i18n/languages.js`. Build lại web hoặc Android để đưa cùng nguồn bản dịch vào payload của nền tảng đó.
