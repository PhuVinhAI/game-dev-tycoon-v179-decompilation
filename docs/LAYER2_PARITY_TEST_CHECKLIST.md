# Layer 2 Parity Test Checklist

Trạng thái: **đã đóng cho phạm vi tự động Node-safe**. Dự án hiện ở **Phase 4**, nên checklist này là tài liệu lịch sử/hồi quy, không còn là chuẩn bắt buộc cho test mới.

Mục tiêu Layer 2 là đảm bảo các file đã refactor ở Layer 3 có kiểm chứng tự động phù hợp, chạy song song refactor và lát cắt monolith khi có thể. Runtime NW.js/game thật vẫn là smoke test thủ công khi cần.

Từ Phase 4, test cho tính năng hoặc hành vi mới phải mô tả hợp đồng core/runtime mong muốn. Chỉ dùng parity với monolith khi refactor trung tính, khi cần khóa hồi quy lịch sử, hoặc khi cần khảo cổ hành vi gốc.

## Harness Hiện Có

| Hạng mục | File | Trạng thái |
|---|---|---|
| Runtime VM refactor/monolith | `tests/helpers/game-runtime.js` | Đang dùng |
| Literal parity helper | `tests/helpers/literal-parity.js` | Đang dùng |
| Source/syntax manifest | `tests/parity/source-parity.test.js` | Đang dùng |
| Behavior parity Node-safe | `tests/parity/*.test.js` | Đang dùng |

## Bao Phủ Tự Động

| Nhóm | Kiểu test | Trạng thái |
|---|---|---|
| Layer 3 source manifest | `build/parts.json` + syntax Acorn | Xong |
| Serializers/persistence | roundtrip và fixture parity | Xong |
| Content data | key/data/helper parity | Xong |
| Models | constructor/save/load/helper parity | Xong |
| Simulation Node-safe | scenario/function parity | Xong |
| Core/platform Node-safe | behavior/source/literal parity | Xong |
| UI/visual Node-safe | fake DOM/createjs/jQuery behavior parity | Xong |
| UI/visual DOM/canvas thật | smoke thủ công khi cần | Ngoài phạm vi Layer 2 tự động |
| Native Steam/Greenworks/Windows thật | smoke thủ công khi cần | Ngoài phạm vi Layer 2 tự động |

## Lệnh Verify

```powershell
npm test
node build.mjs --no-deploy
npm run validate-assets
node --check game\compressed\codeNw.js
node tools\check-free-vars.mjs
git diff --check
```

Hoặc chạy gọn:

```powershell
npm run verify
git diff --check
```

## Giới Hạn Có Chủ Ý

- Không eval nguyên monolith trong Node vì bundle gốc kích hoạt DOM/NW/Steam lúc load.
- Không giả lập toàn bộ NW.js, canvas, audio hoặc native Steam extension trong Vitest.
- Không bắt test Phase 4 mới phải tạo lát cắt monolith tương ứng.
- Các phần runtime thật cần smoke test bằng `npm run dev:game` hoặc sau `npm run export:game` khi thay đổi chạm đến chúng.

## Mốc Đã Đóng

| Ngày | Mốc | Kết quả |
|---|---|---|
| 2026-06-12 | Layer 2 baseline | Source/literal/behavior parity nền |
| 2026-06-12 | Serializers/content/simulation/persistence/core | Parity Node-safe mở rộng |
| 2026-06-12 | Models/core/platform P3 | Parity Node-safe mở rộng |
| 2026-06-12 | Heavy simulation | Sales/Reviews/Achievements/Media |
| 2026-06-12 | Game manager/native wrapper | GameManager/Steam/Greenworks/WindowsIntegration |
| 2026-06-12 | UI/visual source + Node-safe behavior | Tổng test hiện tại: `npm test` xanh 98 test |
