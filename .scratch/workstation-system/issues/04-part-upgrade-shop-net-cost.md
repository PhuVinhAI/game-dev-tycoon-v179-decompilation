# Issue 04: Nâng cấp CPU/RAM/GPU/Storage với net cost và auto-resell

Status: completed
Type: AFK
User stories covered: 11, 12, 13, 14, 15, 16, 17, 49, 50, 52

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Tạo luồng xem Workstation và nâng từng HardwarePart. Người chơi mở Workstation từ slot có máy, xem CPU/RAM/GPU/Storage đang gắn, chọn part mới đang bán, thấy net cost sau resale part cũ, và nâng cấp nếu đủ tiền.

Lát cắt này chưa cần timeline discontinue đầy đủ ngoài việc dùng danh sách part đang active do catalog cung cấp.

## Acceptance criteria

- [x] Workstation detail hiển thị đủ CPU, RAM, GPU và Storage đang gắn.
- [x] Mỗi category có danh sách part nâng cấp hợp lệ, không yêu cầu ảnh model riêng.
- [x] UI hiển thị giá part mới, giá resale part cũ và net cost phải trả.
- [x] Nếu cash không đủ net cost, hành động upgrade bị khóa hoặc bị từ chối rõ ràng.
- [x] Upgrade thành công trừ đúng net cost, ghi cash log hợp lý và thay đúng part trong Workstation.
- [x] Part cũ được auto-resell, không tạo loose part inventory.
- [x] Save/load sau upgrade giữ đúng part mới.
- [x] UI dùng icon tĩnh cho category part và không phụ thuộc bất kỳ mod nào hay runtime Lucide.
- [x] Có test cho upgrade từng category, net cost, thiếu tiền, resale và save/load.
- [x] Có smoke test UI cho Workstation detail và upgrade thành công/thất bại.

## Blocked by

- Issue 02: Mua Workstation trước khi mở luồng tuyển nhân viên

## Implementation notes

Hoàn tất luồng xem và nâng cấp linh kiện Workstation: service có catalog part theo CPU/RAM/GPU/Storage, lọc danh sách nâng cấp hợp lệ, tính resale part cũ theo hệ số 50%, tính net cost, chặn thiếu tiền/sai category/downgrade/same part và tự thay part sau khi trừ tiền. UI Workstation detail hiển thị 4 category, part đang gắn, danh sách nâng cấp, giá part mới, resale và net cost; khi thiếu tiền nhãn chi phí chuyển đỏ và nút OK bị lắc. Slot có Workstation vẫn giữ nút tuyển nhân viên chính, thêm nút icon phụ để mở detail; nhân viên có Workstation cũng có mục context menu để mở detail. Icon là SVG tĩnh copy từ `lucide-static` trong `node_modules` vào core asset, runtime không load Lucide framework và không phụ thuộc bất kỳ mod nào.

Files created:

- `game/images/workstation/icon_cpu.svg` - icon CPU tĩnh copy từ `lucide-static/icons/cpu.svg`.
- `game/images/workstation/icon_ram.svg` - icon RAM tĩnh copy từ `lucide-static/icons/memory-stick.svg`.
- `game/images/workstation/icon_gpu.svg` - icon GPU tĩnh copy từ `lucide-static/icons/monitor-up.svg`.
- `game/images/workstation/icon_storage.svg` - icon Storage tĩnh copy từ `lucide-static/icons/hard-drive.svg`.
- `game/images/workstation/icon_workstation.svg` - icon Workstation tĩnh copy từ `lucide-static/icons/monitor.svg`.
- `game/images/workstation/icon_upgrade.svg` - icon nâng cấp tĩnh copy từ `lucide-static/icons/circle-fading-arrow-up.svg`.
- `game/images/workstation/icon_warning.svg` - icon cảnh báo tĩnh copy từ `lucide-static/icons/triangle-alert.svg`.
- `tests/unit/workstation-upgrade-flow.test.js` - test acceptance cho upgrade từng category, net cost/resale, thiếu tiền, save/load và smoke UI detail.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm catalog HardwarePart nâng cấp, icon/category metadata, helper active shop, net cost/resale và API `canUpgradePart`/`upgradePart`.
- `src/presentation/ui/company/staff.js` - thêm modal Workstation detail, render category/part/upgrade list và xử lý upgrade thành công/thất bại.
- `src/presentation/ui/init.js` - thêm mục context menu `Workstation...` cho nhân vật đang có máy.
- `src/presentation/visuals/visuals-manager.js` - thêm nút icon xem Workstation trên slot có máy mà vẫn giữ nút tuyển nhân viên chính.
- `game/defaultBrowser.html` - thêm template `#workstationDialog`.
- `game/css/layout.css` - thêm style cho detail Workstation, danh sách upgrade và nút icon xem Workstation.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau khi thêm API/UI Workstation mới.
- `tests/unit/workstation-hiring-flow.test.js` - cập nhật smoke test để kiểm tra nút xem Workstation phụ và giữ luồng tuyển nhân viên.
- `package.json` - thêm `lucide-static` vào dev dependency làm nguồn icon tĩnh.
- `package-lock.json` - cập nhật lockfile cho `lucide-static`.
- `.scratch/workstation-system/issues/04-part-upgrade-shop-net-cost.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 04.

Files deleted:

- Không có.
