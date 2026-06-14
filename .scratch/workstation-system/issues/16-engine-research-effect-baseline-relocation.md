# Issue 16: Engine/research effect + baseline relocation

Status: ready-for-agent
Type: AFK
User stories covered: 29, 30, 31, 32, 33

## Parent

`.scratch/workstation-system/PRD-chassis-preset-redesign.md`

## What to build

Đảm bảo Workstation effect vẫn áp dụng đúng cho tạo engine và nghiên cứu, không áp dụng cho training, vacation hoặc idle. Chuyển player baseline relocation từ dùng Preset sang dùng Chassis: khi chuyển văn phòng, slot 0 được nâng Chassis lên mức tương ứng nếu Chassis mới cao hơn, giữ nguyên part nào mạnh hơn baseline, và bổ sung thêm slot nếu Chassis mới có nhiều slot hơn. Staff Chassis không tự động nâng cấp khi relocation.

## Acceptance criteria

- [ ] Engine creation vẫn nhận speed/output modifier từ Workstation của từng nhân viên.
- [ ] Research vẫn nhận speed/output modifier từ Workstation của từng nhân viên.
- [ ] Training, vacation, idle không nhận bonus hoặc penalty từ Workstation.
- [ ] `applyPlayerBaselineForLevel` chuyển sang dùng `PLAYER_BASELINE_CHASSIS_IDS`.
- [ ] Relocation chỉ nâng Chassis slot 0 nếu Chassis mới cao hơn; giữ part mạnh hơn baseline; không auto-upgrade staff.
- [ ] Có tests cho engine/research effect, training/vacation/idle không bị ảnh hưởng, baseline relocation.
- [ ] Build và test đầy đủ pass.

## Blocked by

- Issue 10: Chassis data model + buy Chassis flow
- Issue 12: Project Hardware Requirement tổng tier + balance
