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

Kiểm tra coverage dịch so với core readable:

```powershell
npm run i18n:audit:vi
```

Tự thêm key còn thiếu vào `vi.js`:

```powershell
npm run i18n:fix:vi
```

Script audit quét text `.localize()`, token HTML `ll:{...}`, và một nhóm text
hardcode trong UI gốc. Runtime của mod cũng vá lại text/tooltip/value mới sinh
sau khi game mở dialog hoặc panel, nên các hardcode đã nằm trong `vi.js` vẫn có
thể bị ghi đè mà không cần sửa core.
