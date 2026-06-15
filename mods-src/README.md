# Workspace Mod

Đặt project mod thường trong thư mục này. Đây là mod nhóm 2: copy vào `mods/`
của game, bật trong UI Mods, rồi chạy sau khi core đã load.

Triển khai toàn bộ mod:

```powershell
npm run mods:deploy
```

Triển khai một mod:

```powershell
npm run mods:deploy -- gdtx-runtime
```

Triển khai toàn bộ mod rồi chạy game:

```powershell
npm run mods:run
```

Mỗi thư mục mod cần có `package.json` hợp lệ với Game Dev Tycoon.

```text
mods-src/
  gdtx-runtime/
    package.json
    main.js
```
