# Tech Industry Tycoon

Workspace phát triển core của Tech Industry Tycoon v1.7.9. Game chạy cục bộ trên web, Windows và Android. Giao diện TAG của Bellwood Studios được tích hợp vào core và xuất hiện ngay khi mở game.

## Chạy Game

Từ thư mục repo, cài các gói Node một lần.

```powershell
npm install
```

**Bản web** dùng mục tiêu Chrome 158 và chạy tại [127.0.0.1:4179](http://127.0.0.1:4179/) bằng lệnh sau.

```powershell
npm run web
```

**Bản Windows** chạy trực tiếp bằng NW.js SDK 0.121.0. Lệnh tự chuẩn bị SDK và mở DevTools. Thêm `-- --no-devtools` để mở game bình thường.

```powershell
npm run dev:game
```

**Bản Android** cần JDK 21 và Android SDK để build, và Android System WebView 158 trở lên để chơi. APK debug được tạo tại `android/app/build/outputs/apk/debug/app-debug.apk`.

```powershell
npm run apk:debug
```

## Phát Triển

```powershell
npm run verify
git diff --check
```

`npm run verify` chạy test core, ghép bundle, kiểm tra tài nguyên, cú pháp và biến tự do. Với thay đổi giao diện, mở bản web để [thử trực tiếp trong game](docs/QUICK_TEST.md#kiểm-thử-giao-diện-tag-trên-web).

| Tài liệu | Nội dung |
|---|---|
| [Quy tắc repo](AGENTS.md) | Quy tắc chỉnh source, bản dịch và giao diện TAG. |
| [Kiến trúc](docs/ARCHITECTURE.md) | Thứ tự nạp script, phần dùng chung và khác biệt giữa các nền tảng. |
| [Quy trình phát triển](docs/DEVELOPMENT_WORKFLOW.md) | Lệnh build, debug, cách thêm tính năng và kiểm tra trước khi bàn giao. |
| [Kiểm tra nhanh](docs/QUICK_TEST.md) | Kiểm thử UI, lưu và tải lại, QuickTest, desktop và APK. |
| [Luồng gameplay](docs/GAME_FEATURE_FLOW.md) | Tính năng hiện có theo tiến trình người chơi. |
| [Bản đồ runtime](docs/RUNTIME_SOURCE_MAP.md) | Điểm vào, thứ tự nạp, API dùng chung và phụ thuộc tra lúc chạy. |
| [Thương hiệu và ghi công](docs/BRANDING.md) | Định danh ứng dụng, icon chính thức và tư liệu được giữ lại. |

## Bố Cục Repo

- `src/` chứa logic core và UI runtime. `build/parts.json` xác định thứ tự ghép `game/compressed/codeNw.js`.
- `src/presentation/tag/` chứa mã giao diện TAG. `game/tag-ui/` chứa CSS, SVG và tài nguyên TAG. `game/i18n/languages/` chứa source bản dịch.
- `game/mods/` chứa các mod chạy cùng game. Sửa QuickTest trực tiếp trong `game/mods/techtycoon-quickTest/` và dùng `npm run web -- --quick-test` để [mở nhanh các màn trên web](docs/QUICK_TEST.md#mod-quicktest).
- `android/` chứa dự án Capacitor. `tests/` chứa test Vitest cho hành vi core và runtime.
