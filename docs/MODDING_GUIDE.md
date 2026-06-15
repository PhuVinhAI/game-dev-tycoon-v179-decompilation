# Hướng Dẫn Mod

Tài liệu này chỉ nói về mod thường của Game Dev Tycoon: một thư mục trong
`mods/`, bật trong UI Mods của game, và load sau core.

## Mô Hình

Mod nhóm 2 là dạng chuẩn của workspace này:

- deploy thư mục mod vào `mods/` của game;
- dùng `gdt-modAPI` khi nó đủ tiện;
- chạy sau `codeNw.js` và mod bridge;
- patch object runtime đã tồn tại trong page;
- lưu dữ liệu của mod vào key riêng.

Không xem sửa core là quy trình mod chính. Source readable là bản đồ để đọc,
còn thứ ship cho người chơi vẫn là mod thường.

## Patch Sạch

Bắt đầu từ runtime owner nhỏ nhất đang giữ hành vi cần đổi:

- wrap hàm global/prototype đã expose;
- gọi hàm gốc nếu vẫn cần side effect gốc;
- thêm/sửa state sau khi hàm gốc chạy;
- cập nhật UI/visual thông qua owner đã tạo nó;
- lưu state trong `company.flags.<modKey>` hoặc `GDT.getDataStore`.

Cách này đủ cho phần lớn gameplay, UI, visual, save migration, công thức, và mở
rộng content mà người chơi gặp sau khi mod load.

## Patch Bẩn Khi Cần

Nếu hook sạch không chạm được hành vi cần sửa, vẫn giữ dạng mod thường nhưng
patch runtime mạnh tay hơn:

- thay hàm cha lớn hơn đang ôm local/private behavior;
- dựng lại dialog, stage, card, button, hoặc state sau khi code gốc chạy;
- copy một phần logic quyết định nội bộ vào mod;
- ép game refresh, reload, hoặc chạy lại flow liên quan;
- patch trực tiếp DOM/canvas/runtime object đang sống.

Những cách này phụ thuộc mạnh hơn vào hình dạng core hiện tại, nên phải cô lập
patch theo module, kiểm tra version game, và đọc lại `src/` trước khi sửa.

## UI

Dùng jQuery/UI gốc của game cho workflow có sẵn. React/Tailwind chỉ nên dùng cho
panel mới tách biệt mà mod tự sở hữu toàn bộ DOM, ví dụ shop cấu hình riêng. Nếu
dùng Tailwind thì tắt preflight và prefix class để không đụng style vanilla.

## TypeScript

Có thể viết bằng TypeScript, nhưng file đưa vào game nên là JavaScript thường:

- bundle dạng IIFE/browser;
- cú pháp tương thích ES5 càng tốt;
- không runtime ESM import trong game;
- không phụ thuộc dev server trong game.

## Triển Khai

Phát triển trong `mods-src/`, rồi deploy vào game:

```powershell
npm run mods:deploy
npm run mods:deploy -- gdtx-runtime
npm run mods:run
```

Sau khi bật mod trong UI Mods của game, restart game để `modSupport.js` đọc lại
danh sách mod đã bật.

## Đọc Core

Tài liệu chỉ ghi hướng chung. Muốn biết hook cụ thể thì đọc `src/`:

- `src/core/`: state, transition, save/load, tick flow;
- `src/domain/`: model, công thức, content, review, sales, research;
- `src/presentation/ui/`: dialog, menu, staff, màn tạo/phát triển game;
- `src/presentation/visuals/`: canvas stage, văn phòng, worker, điểm, hiệu ứng.
