# Layer 3 Refactor Checklist

Trạng thái: **đã đóng ngày 2026-06-12**.

Layer 3 đã hoàn tất mục tiêu đọc hiểu source: đặt tên biến/hàm cục bộ rõ hơn, thêm comment tiếng Việt ở các module khó, tách hết IIFE/fragment vắt qua file và giữ bundle legacy chạy bằng global script.

Ghi chú Phase 4: tài liệu này chỉ dùng khi làm refactor trung tính hoặc khảo cổ lịch sử. Khi triển khai tính năng/hành vi mới, không cần buộc test phải theo monolith; hãy test theo hợp đồng core/runtime mong muốn.

## Phạm Vi Hiện Tại

| Hạng mục | Trạng thái |
|---|---|
| Source trong `src/` | Đã split/refactor theo layer hiện tại |
| `build/parts.json` | 126 entry, là thứ tự load duy nhất |
| File refactor chính | 124 file được track bởi test source parity |
| File intentional non-refactor | `src/boot/copyright.js`, `src/_monolith/remainder.js` |
| IIFE/fragment vắt qua file | Không còn |
| ESM/runtime migration | Không hoạt động; runtime vẫn dùng legacy global bundle |

`src/bootstrap.js` placeholder ESM đã bị xóa vì không nằm trong build hiện tại và dễ gây hiểu nhầm rằng repo đang migrate sang ESM.

## Quy Tắc Khi Refactor Tiếp

1. Chỉ đổi tên biến cục bộ, tham số hoặc helper nội bộ khi chắc chắn không đổi hành vi.
2. Không đổi global/API public, property save game, DataStore key, localization key hoặc string gameplay nếu chưa có migration rõ ràng.
3. Không sửa trực tiếp `game/compressed/codeNw.js`; bundle này phải sinh từ `src/`.
4. Nếu thêm file source mới, thêm path vào `build/parts.json` đúng vị trí legacy load order.
5. Sau thay đổi trung tính, ưu tiên chạy các tool parity phù hợp nếu cần khóa hành vi cũ:

```powershell
node tools/diff-strings.mjs <file>
node tools/diff-numbers.mjs <file>
node tools/diff-structure.mjs <file>
node tools/check-free-vars.mjs
```

## Verify Bắt Buộc

```powershell
npm run verify
git diff --check
```

`npm run verify` hiện chạy test, build không deploy, validate asset, syntax check bundle và free-var check.

## Quirk Gốc Đã Xác Minh

Các mục dưới đây là hành vi/bug có sẵn từ monolith gốc, không phải lỗi do split/refactor:

- `h`, `x`, `y` implicit global trong `presentation/ui/init.js`.
- `msg` implicit global trong `decisions/interviews-finance.js`.
- `e` chưa khai báo trong error-path của `platform/greenworks.js`.
- Một số typo public/save key phải giữ nguyên để tương thích save/mod.

Nhật ký refactor theo từng wave đã được bỏ khỏi working checklist để tránh nhầm với việc còn đang migrate. Khi cần khảo cổ chi tiết, dùng git history.
