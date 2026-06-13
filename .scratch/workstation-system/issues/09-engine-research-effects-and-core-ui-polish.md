# Issue 09: Workstation effect cho engine/research và hoàn thiện UI core style TAG_Mod

Status: ready-for-agent
Type: AFK
User stories covered: 26, 27, 28, 29, 49, 50, 53, 58

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Mở rộng Workstation effect sang tạo engine và research, đồng thời hoàn thiện UI core theo visual language TAG_Mod với SVG tĩnh copy vào core. Workstation không ảnh hưởng training, vacation hoặc idle. UI phải đứng độc lập trong core, không phụ thuộc TAG_Mod và không load Lucide runtime.

Lát cắt này là bước hoàn thiện vertical slice: cùng một Workstation đã mua/nâng cấp có tác động nhất quán trên game dev, engine creation và research, đồng thời giao diện đủ sạch để dùng lâu dài.

## Acceptance criteria

- [ ] Engine creation dùng Workstation của từng staff member để điều chỉnh speed/output phù hợp.
- [ ] Research dùng Workstation của từng staff member để điều chỉnh progress/output phù hợp.
- [ ] Training không nhận bonus hoặc penalty từ Workstation.
- [ ] Vacation và idle không nhận bonus hoặc penalty từ Workstation.
- [ ] UI Workstation dùng style core gần TAG_Mod: layout, màu, trạng thái warning, button và panel nhất quán.
- [ ] SVG tĩnh cho Workstation/PC, CPU, RAM, GPU, Storage, upgrade, sell, warning và confirm/cancel nằm trong core assets.
- [ ] Không có runtime dependency vào TAG_Mod, `tagMod`, Lucide framework hoặc `node_modules`.
- [ ] Nếu TAG_Mod override UI/CSS làm vỡ Workstation UI, chỉ chỉnh phần override cần thiết để không che/hỏng core UI.
- [ ] Có test cho engine effect, research effect và training/vacation/idle không bị ảnh hưởng.
- [ ] Có smoke test UI core và smoke test khi TAG_Mod được bật nếu override hiện có chạm vào cùng dialog/container.

## Blocked by

- Issue 08: Project Hardware Requirement và soft penalty trong phát triển game
