# GDT Tiếng Việt

Mod thường cho Game Dev Tycoon v1.7.9. Mod nạp `vi.js`, đăng ký `Languages.vi`,
đặt ngôn ngữ game thành `vi`, rồi vá lại phần UI đã render trước khi mod load.

Triển khai riêng mod này:

```powershell
npm run mods:deploy -- gdt-vietnamese
```

Sau khi copy vào thư mục `mods/` của game, bật mod trong panel Mods rồi restart
game. Từ lần vào sau, mod tự chọn `Tiếng Việt` và các text mới sinh qua
`.localize()` sẽ dùng gói dịch tiếng Việt.

File dịch chính là `vi.js`. Muốn sửa câu dịch thì sửa trực tiếp trong file đó.
