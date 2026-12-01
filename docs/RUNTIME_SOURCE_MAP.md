# Bản đồ runtime

Tra điểm vào, thứ tự khởi động và API dùng chung giữa core, TAG và mod.

## Điểm vào và thứ tự nạp

1. Manifest `game/package.json` trỏ tới `game/defaultBrowser.html` trên NW.js. Build web và Android tạo `index.html` từ cùng mẫu trong `build/web/` và `build/mobile-www/`.
2. HTML nạp thư viện nền trước. Chuỗi script của game trong mẫu HTML theo thứ tự sau.

   `i18n/languages.js` → `compressed/codeNw.js` → `js/TechTycoon.js` → `js/mod-persistence.js` → `js/modSupport.js` → `compressed/tagUi.js`

3. `build/parts.json` quy định thứ tự khởi tạo các module ESM trong `codeNw.js`. `src/presentation/tag/index.js` là điểm vào của `tagUi.js` và quy định thứ tự cài các màn TAG.
4. `src/boot/splash-startup.js` khởi tạo game và kho dữ liệu, chờ TAG nạp bản dịch, thư viện biểu đồ và cài giao diện, rồi gọi `ModSupport.init()` và mở menu TAG.

## API dùng chung

`src/runtime/compatibility.js` dùng `publishRuntime` để công bố API cho TAG, mod và các tham chiếu tra lúc chạy.

| API | Nơi công bố | Vai trò |
| --- | --- | --- |
| `GameManager` | `src/core/game-manager.js` | Khởi tạo ván, điều phối tiến trình và lưu/tải. |
| `UI` | `src/presentation/ui/init.js` | Menu, hộp thoại và các điểm mở rộng giao diện. |
| `CanvasManager` | `src/presentation/visuals/canvas-manager.js` | Khởi tạo và vẽ canvas của game. |
| `DataStore` | `src/persistence/data-store.js` | Thiết lập và các ô lưu cục bộ. |
| `Company` | `src/domain/models/company.js` | Trạng thái công ty và khôi phục dữ liệu công ty từ bản lưu. |
| `Localization` | `src/core/localization.js` | Tra bản dịch và xử lý token HTML. |
| `Research`, `Topics`, `Platforms` | `src/domain/content/research/items.js`, `src/domain/content/topics.js`, `src/domain/content/platforms.js` | Danh mục gameplay được TAG và mod sử dụng. |
| `RuntimeEnv`, `PlatformShim` | `src/platform/runtime-env.js`, `src/core/platform-shim.js` | Nhận diện môi trường và gọi API theo nền tảng. |
| `tagMod`, `MOD_DIR` | `src/presentation/tag/index.js` | Khởi tạo TAG và định vị tài nguyên giao diện. |
| `TechTycoon` | `game/js/TechTycoon.js`, `game/js/mod-persistence.js` | Sự kiện, nạp script và kho dữ liệu mod. TAG lưu thiết lập bằng khóa `TAGMod`. |
| `ModSupport` | `game/js/modSupport.js` | Tìm, bật và nạp mod theo phụ thuộc, đối chiếu mod khi tải bản lưu. |
| `AndroidModBridge`, `AndroidInputBridge` | [MainActivity.java](../android/app/src/main/java/com/phuvinhai/techindustrytycoon/MainActivity.java) | Đọc mod và nhận dữ liệu nhập từ giao diện Android. |

## Phụ thuộc tra lúc chạy

- Dùng `import` tĩnh cho phụ thuộc core đã khởi tạo theo `build/parts.json`. Với module khởi tạo sau, tra qua `runtimeGlobals` trong hàm hoặc callback cần dùng.
- `src/boot/splash-startup.js` tra `runtimeGlobals.CanvasManager` khi dựng canvas và `runtimeGlobals.UI` khi quay lại menu. `src/core/game-manager.js` tra `runtimeGlobals.Company` khi tạo công ty hoặc khôi phục bản lưu.
- TAG bọc một số hàm trên `UI` qua `tagMod.patch` trong `src/presentation/tag/util.js`. Khi sửa hành vi của hộp thoại, đọc cả hàm core lẫn module TAG cài phần bọc.

Sinh lại bằng `npm run docs:runtime-map`. Đối chiếu bằng `npm run docs:runtime-map:check`.
