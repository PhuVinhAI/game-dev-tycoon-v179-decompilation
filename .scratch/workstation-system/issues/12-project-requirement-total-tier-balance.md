# Issue 12: Project Hardware Requirement tổng tier + balance

Status: ready-for-agent
Type: AFK
User stories covered: 15, 16, 17, 36

## Parent

`.scratch/workstation-system/PRD-chassis-preset-redesign.md`

## What to build

Refactor cách tính `Project Hardware Requirement` để tính theo **tổng tier** của từng category trên toàn bộ slot Chassis, thay vì so sánh từng part đơn lẻ với required tier. Điều chỉnh base requirement theo game size và giảm feature bonus coefficient để khớp với timeline Chassis. Penalty công thức giữ nguyên, nhưng `deficitScore` bây giờ dựa trên tổng deficit per category.

## Acceptance criteria

- [ ] `getHardwareStatus` tính `requiredTotal[category] = (base[category] + featureBonus[category]) * chassis.slots[category]`.
- [ ] `actualTotal[category] = sum(part.tier)` của các part trong category đó.
- [ ] `deficit[category] = max(0, requiredTotal - actualTotal)`.
- [ ] `deficitScore` và `legacyScore` vẫn dùng work-item weights như cũ.
- [ ] Base `PROJECT_SIZE_REQUIREMENTS` cho Large/AAA được hạ xuống; feature bonus coefficient giảm.
- [ ] Penalty không hard-gate; project vẫn bắt đầu được dù Workstation yếu.
- [ ] Có tests cho requirement theo tổng tier, deficit với nhiều slot, penalty per-staff, không hard-gate.
- [ ] Build và test đầy đủ pass.

## Blocked by

- Issue 10: Chassis data model + buy Chassis flow
