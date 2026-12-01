# API Mod Cục Bộ

Gói `techtycoon-modAPI` cung cấp hàm đăng ký nội dung cho các mod của Tech Industry Tycoon. Điểm vào [`modAPI.js`](modAPI.js) nạp phần kiểm tra dữ liệu, các API và ví dụ.

- Chủ đề dùng `TechTycoon.addTopics` trong [`api/topics.js`](api/topics.js).
- Nền tảng dùng `TechTycoon.addPlatform` trong [`api/platforms.js`](api/platforms.js).
- Sự kiện dùng `TechTycoon.addEvent` trong [`api/events.js`](api/events.js).
- Nghiên cứu dùng `TechTycoon.addResearchItem` trong [`api/research.js`](api/research.js).

Xem [ví dụ trong repo](examples/examples.js) và [manifest của gói](package.json) khi khai báo phụ thuộc cho mod. Core khởi tạo `TechTycoon.getDataStore` qua [`mod-persistence.js`](../../js/mod-persistence.js) trước khi nạp các mod tùy chọn.
