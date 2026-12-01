# Quy tắc làm việc trong repo

- Luôn viết tiếng Việt có dấu trong câu trả lời, tài liệu, checklist, comment mới và hướng dẫn sử dụng.
- Không viết tiếng Việt không dấu để né lỗi terminal hoặc lỗi patch. Nếu công cụ hiển thị mojibake, vẫn phải ghi nội dung UTF-8 có dấu vào file.
- Tất cả file text mới phải dùng UTF-8.
- Khi cần sửa tài liệu tiếng Việt, kiểm tra lại bằng `Select-String` hoặc `node` đọc UTF-8 để chắc chắn nội dung lưu đúng dấu.
- Dự án đang phát triển trực tiếp trên core hiện tại. Test mới đặt trong `tests/` và bám hành vi core/runtime mong muốn.
- Core game dùng ngôn ngữ gốc là tiếng Anh trong source/runtime; khi thêm nội dung tiếng Việt, giữ chuỗi tiếng Anh làm key/gốc trước rồi thêm bản dịch vào `game/i18n/languages/vi.js`.
- Khi thêm/sửa bất kỳ chuỗi runtime nào có `.localize(...)` hoặc token HTML `ll:{...}` trong `src/`, `game/defaultBrowser.html`, `game/js/`, `game/tag-ui/`, `game/mods/`, phải cập nhật luôn bản dịch tiếng Việt tương ứng trong `game/i18n/languages/vi.js`. Nếu chuỗi có comment localize thì thêm key đúng cả `value` và `comment`, không chỉ thêm bản không comment.
- Khi thêm/sửa tên hoặc mô tả dữ liệu runtime được hiển thị cho người chơi và đã/đang đi qua `.localize()` (ví dụ Research, platform news, workstation chassis/part/preset), phải rà `game/i18n/languages/vi.js` trong cùng lượt để không để UI tiếng Việt rơi về tiếng Anh.
- Sau khi sửa file ngôn ngữ lẻ trong `game/i18n/languages/*.js`, chạy `npm run build:i18n` để sinh lại `game/i18n/languages.js`; không sửa tay `game/i18n/languages.js` nếu có nguồn lẻ tương ứng.
- Viết mã core trong `src/` bằng JavaScript hiện đại và ESM. Ưu tiên `const`, dùng `let` cho biến cần gán lại. Dùng hàm thường khi cần `this` động, `arguments` hoặc tương thích constructor.
- Dùng phạm vi riêng của ESM cho biến và hàm nội bộ. Dùng block khi cần giữ phạm vi nhỏ hơn trong cùng module.
- Dùng import tĩnh cho phụ thuộc đã khởi tạo. `build/parts.json` quy định thứ tự khởi tạo core. Với tham chiếu tới module khởi tạo sau, chỉ tra qua `runtimeGlobals` tại thời điểm sử dụng. Gắn API mà TAG và mod hiện có sử dụng qua `publishRuntime`.
- Mã TAG nằm trong `src/presentation/tag/` và dùng ESM. Giữ thứ tự khởi tạo tại `index.js`, import helper giữa các module và công bố API tương thích qua `tagMod`.
- esbuild tạo bundle core và TAG riêng theo nền tảng ở cả bản thường lẫn production. Xem cấu hình đích trong `build.mjs` và ngưỡng WebView trong `capacitor.config.json`. Kiểm tra API mới trên runtime đích vì trình build chỉ hạ cú pháp. Mod và bridge nạp trực tiếp tiếp tục dùng API classic script.
- Khi sửa hoặc thêm tính năng trong game/mod runtime, không tự ý thêm framework mới hoặc framework hiện đại lớn. Ưu tiên framework/vendor đang có trong game như jQuery, jQuery UI, CreateJS/EaselJS/SoundJS và helper UI/core hiện tại.
- Nếu thật sự cần thư viện ngoài cho runtime game/mod, phải chọn bản browser global/UMD/IIFE phù hợp với legacy runtime, ưu tiên bản cũ tương thích thay vì bản mới nhất. Có thể tải qua npm để quản lý nguồn, nhưng runtime không được load trực tiếp từ `node_modules`; phải xuất/copy artifact đã kiểm tra vào `game/libs/`, `game/Scripts/` hoặc thư mục `libs/` của mod rồi load theo thứ tự rõ ràng.
- Trước khi dùng thư viện ngoài trong runtime, phải kiểm tra xung đột global/CSS/prototype/load order, đặc biệt không ghi đè `$`, `jQuery`, `createjs`, `GameManager`, `UI`, `DataStore` hoặc mod API. Nếu thư viện thêm CSS hoặc polyfill, phải smoke test UI, boot, save/load và mod liên quan.
- Khi thêm logic runtime mới, ưu tiên tách file nhỏ, namespace/global hiện có, adapter rõ ràng và test parity; không đổi bản chất gameplay, save/load, UI logic, mod API hoặc workflow người chơi nếu không được yêu cầu rõ.
- Trước khi sửa game runtime core, đọc `docs/RUNTIME_SOURCE_MAP.md` và `build/parts.json` để nắm thứ tự load, global chính và file liên quan. File map chỉ là bản đồ định hướng để search/đọc đúng chỗ; không được đoán bừa từ map. Khi sửa tính năng hoặc bug cụ thể, phải đọc kỹ source thật và các dependency liên quan trước khi chỉnh. File map này chỉ áp dụng cho core runtime; không cần đọc source mod riêng nếu không sửa mod loader hoặc hành vi mod.
- Khi thêm/xóa/đổi vị trí file runtime hoặc thay đổi global/load order quan trọng, chạy check/test liên quan trước. Nếu check ổn thì chạy `npm run docs:runtime-map` để cập nhật `docs/RUNTIME_SOURCE_MAP.md`, rồi chạy `npm run docs:runtime-map:check` để xác nhận file map khớp source hiện tại.

## Giao diện TAG

- Mọi UI mới hoặc được sửa trong game phải bám phong cách TAG tích hợp trong core. Đối chiếu với màn TAG tương tự đang chạy và tái dùng thành phần phù hợp trong `game/tag-ui/` cho bố cục, nút, danh sách, hộp thoại và các trạng thái tương tác.
- Khi cần icon mới, tự viết tệp SVG trong `game/tag-ui/Img/SVG/`. Chỉ dùng lại icon sẵn có nếu nó thật sự phù hợp về ý nghĩa, nét vẽ, tỷ lệ và độ tương phản trong hai chế độ sáng/tối. Nguồn icon UI là các tệp SVG tự viết và icon phù hợp đã có trong repo.
- Mở bản web bằng `npm run web` và thao tác trực tiếp trên các màn bị ảnh hưởng. Dùng QuickTest hoặc trạng thái thử cục bộ để đến nhanh màn cần kiểm tra. Rà bố cục ở chế độ sáng/tối, thao tác chính và các trạng thái liên quan. Ghi lại màn, kích thước cửa sổ và kết quả đã kiểm tra khi bàn giao. Xem [quy trình UI TAG](docs/DEVELOPMENT_WORKFLOW.md#khi-thêm-hoặc-sửa-giao-diện-tag) và [hướng dẫn kiểm thử UI](docs/QUICK_TEST.md#kiểm-thử-giao-diện-tag-trên-web).
- Khi cần thêm hoặc chỉnh lối debug, sửa trực tiếp `game/mods/techtycoon-quickTest/main.js` để chuẩn bị dữ liệu và mở màn thật của game. Chạy `npm run web -- --quick-test` để thử trên web. Xem [cách chỉnh QuickTest](docs/QUICK_TEST.md#chỉnh-quicktest-để-debug).
