# Issue 15: Timeline news + save version + runtime map

Status: ready-for-agent
Type: AFK
User stories covered: 11, 12

## Parent

`.scratch\workstation-system\PRD-chassis-preset-redesign.md`

## What to build

Mở rộng hệ thống tin tức công nghệ Workstation để báo khi Chassis mới mở bán hoặc sắp ngừng bán, bên cạnh tin tức cho part/preset hiện có. Bump save version lên 10 để đánh dấu redesign Chassis+Preset. Cập nhật runtime source map nếu có thay đổi file/load order.

## Acceptance criteria

- [ ] `WorkstationService.getTimelineNewsEvents` bao gồm cả Chassis release và Chassis warning.
- [ ] `Media.createWorkstationTimelineNotification` có text phù hợp cho Chassis release/warning.
- [ ] Save version trong `src/core/game-manager.js` được bump lên `10`.
- [ ] Không cần migration từ save cũ preset-only; save cũ được chấp nhận break.
- [ ] `docs/RUNTIME_SOURCE_MAP.md` được cập nhật nếu có thay đổi file runtime.
- [ ] Có tests cho Chassis news timing và warning trước discontinue.
- [ ] Build và test đầy đủ pass.

## Blocked by

- Issue 10: Chassis data model + buy Chassis flow
- Issue 11: Part catalog expansion + vendor field + shop tab category/vendor
