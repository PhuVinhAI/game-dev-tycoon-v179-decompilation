# PRD: Workstation Chassis + Preset Redesign

Status: ready-for-agent
Created: 2026-06-14
Feature slug: workstation-system
Issue tracker: local markdown
Parent: `.scratch/workstation-system/PRD.md`

## Problem Statement

Hệ thống Workstation hiện tại dùng `WorkstationPreset` như một “cấu hình máy hoàn chỉnh”: khi mua preset, người chơi nhận cả khung máy và linh kiện trong một gói duy nhất. Điều này làm mờ ranh giới giữa khung máy (Chassis) và bộ linh kiện (Preset), hạn chế khả năng mở rộng số slot, tier tối đa, và timeline công nghệ theo thời gian thực.

Người chơi muốn cảm giác đầu tư hạ tầng studio rõ ràng hơn: mua **khung máy** trước, sau đó tự do nâng cấp **linh kiện** theo từng hãng và thế hệ. Redesign này tách hai khái niệm, mở rộng catalog phần cứng thực từ 1982–2020, và tổ chức cửa hàng theo category/vendor để dễ tìm kiếm.

## Solution

Tách `Workstation` thành `WorkstationChassis` (khung) và `WorkstationPreset` (cấu hình mặc định):

- `WorkstationChassis` quyết định số slot, tier tối đa, giá mua, maintenance khung và ngày release.
- `WorkstationPreset` chỉ là bộ linh kiện đi kèm khi mua Chassis; Preset không có giá và không có maintenance riêng.
- Mỗi Chassis có một Preset mặc định trong vertical slice đầu.
- Catalog mở rộng lên khoảng 70–90 `HardwarePart` thật từ 1982–2020, chia theo `HardwareVendor`.
- Cửa hàng linh kiện tổ chức theo tab category ngang (CPU/RAM/GPU/Storage) và tab vendor dọc trong mỗi category.
- `Project Hardware Requirement` tính theo **tổng tier** của từng category trên toàn bộ slot của Chassis; base requirement và feature bonus coefficient được điều chỉnh để khớp timeline Chassis.
- Soft penalty giữ nguyên hệ số; maintenance linh kiện giảm 25% để cân bằng với số slot nhiều hơn.

## User Stories

1. As a player, I want to buy a **Chassis** to open a Workstation slot, so that infrastructure investment feels separate from part choices.
2. As a player, I want each Chassis to have a clear number of CPU/RAM/GPU/Storage slots, so that I know how much I can expand.
3. As a player, I want each Chassis to have a max tier limit, so that I cannot install overpowered parts in a weak frame.
4. As a player, I want a **Preset** of default parts bundled with a Chassis, so that I do not have to pick every part from scratch.
5. As a player, I want to upgrade individual parts later, so that I can improve performance without replacing the whole machine.
6. As a player, I want the shop to show only **Chassis** currently available by timeline, so that I do not see future frames too early.
7. As a player, I want the shop to show only **Parts** currently available by timeline, so that discontinued parts do not clutter the catalog.
8. As a player, I want the shop to organize parts by category and vendor, so that I can compare options from Intel, AMD, NVIDIA, etc.
9. As a player, I want to see real hardware names, so that the timeline feels like recognizable technology history.
10. As a player, I want new Chassis generations to unlock over time, so that office upgrades feel tied to real hardware progress.
11. As a player, I want news notifications when a new Chassis or important part generation becomes available, so that I notice upgrades without checking the shop constantly.
12. As a player, I want a warning before important parts leave the shop, so that discontinuation feels fair.
13. As a player, I want discontinued installed parts to keep working, so that old saves and old machines are not broken.
14. As a player, I want outdated parts to create stronger penalties on modern work, so that keeping legacy hardware has a real cost.
15. As a player, I want Project Hardware Requirement to scale with game size and selected features, so that bigger projects need better infrastructure.
16. As a player, I want requirement checks to happen per staff member, so that one weak machine creates a specific weakness.
17. As a player, I want underpowered hardware to slow me down and increase bugs without blocking the project, so that hardware remains a soft choice.
18. As a player, I want the readiness indicator on the project screen to show whether my workstation can handle the chosen project, so that I can decide before committing.
19. As a player, I want maintenance cost to reflect both the Chassis and installed parts, so that running costs feel realistic.
20. As a player, I want empty slots to not add part maintenance, so that I am not punished for unused expansion room.
21. As a player, I want vacant Workstations to have reduced maintenance, so that empty infrastructure still costs something but is less punishing.
22. As a player, I want to sell a vacant Workstation to recover value, so that I can restructure my studio.
23. As a player, I want the player Workstation to never be sold, so that I always have a valid machine.
24. As a player, I want an occupied Workstation to be protected from sale, so that I cannot accidentally break an active employee.
25. As a player, I want replaced parts to auto-resell, so that upgrades stay fast and do not require inventory management.
26. As a player, I want the upgrade price to show net cost after resale, so that I can judge affordability.
27. As a player, I want purchases to require enough cash, so that hardware remains an economic decision.
28. As a player, I want an “Upgrade All Staff” shortcut, so that I do not have to click through every machine.
29. As a player, I want Workstation effects to apply to game development, engine creation, and research, so that investment benefits the core loops.
30. As a player, I want Workstation effects to not apply to training or vacation, so that passive states do not become confusing.
31. As a player, I want the player Workstation baseline to improve when moving offices, so that relocation includes a reasonable minimum machine.
32. As a player, I want baseline upgrades to avoid downgrading manually upgraded parts, so that prior investment is respected.
33. As a player, I want staff Workstations to remain unchanged during office relocation, so that staff hardware investment remains my decision.
34. As a player, I want level 2/3 offices to support staff slots 1..4, so that mid-game hiring capacity remains familiar.
35. As a player, I want level 4 offices to support staff slots 1..6, so that the large office adds room for more machines.
36. As a maintainer, I want Chassis data to be separate from Preset data, so that balancing one does not break the other.
37. As a maintainer, I want each HardwarePart to have a clear `tier`, so that filtering and requirement math stay simple.
38. As a maintainer, I want a vendor catalog grouped by category, so that the shop layout is driven by data.
39. As a maintainer, I want the redesign to reuse existing core UI surfaces, so that the visual layer does not need a full rewrite.
40. As a maintainer, I want all modules to be tested, so that regressions in catalog, state, or effects are caught early.

## Implementation Decisions

- **Tách `WorkstationChassis` và `WorkstationPreset`**:
  - `WorkstationChassis`: `id`, `name`, `tierMax`, `slots` (số slot per category), `cost`, `maintenance`, `releaseDate`.
  - `WorkstationPreset`: `id`, `name`, `chassisId`, `parts` (map category → part id). Không có `cost` và không có `maintenance` riêng.
  - `HardwarePart`: `id`, `name`, `category`, `vendor`, `tier`, `cost`, `maintenance`, `releaseDate`, `discontinueDate`, `performance`.

- **Workstation data model**:
  - `{ slot, chassisId, parts: { cpu, ram, gpu, storage }, occupied, state }`.
  - `state` là `"occupied"` hoặc `"vacant"`, tương đương với `occupied`; giữ lại để tương thích với normalize hiện có.
  - Save serialize giữ `chassisId` thay vì `presetId`; không migration từ save cũ.

- **API Workstation State** (thay thế các API preset-only hiện có):
  - `createWorkstation(slot, chassisId, presetId, occupied)` thay thế `createWorkstationFromPreset(slot, presetId, occupied)`. Hàm này tạo Workstation từ Chassis, áp Preset mặc định của Chassis nếu `presetId` không truyền.
  - `createDefaultWorkstation(slot, occupied)` dùng default Chassis (tương đương Chassis tier 1 / 4 slot cơ bản).
  - `canPurchaseChassisForSlot(company, slot, chassisId)` thay thế `canPurchasePresetForSlot`; kiểm tra cash, timeline active, slot trống, staff-management/capacity/slot hợp lệ, không trùng search.
  - `purchaseChassisForSlot(company, slot, chassisId)` thay thế `purchasePresetForSlot`; trừ `chassis.cost`, ghi cash log, tạo Workstation từ Chassis + preset mặc định, để slot ở trạng thái vacant.
  - `canUpgradePart(company, slot, category, partId)` bổ sung kiểm tra `part.tier <= chassis.tierMax` và đảm bảo số lượng part trong category không vượt quá số slot của Chassis.
  - `upgradePart(company, slot, category, partId)` tự resale part cũ, trừ net cost, ghi cash log.
  - `canSellWorkstation(company, slot)` giữ nguyên guard: chặn slot 0, occupied, searching.
  - `sellWorkstation(company, slot)` trả lại 50% giá trị hiện có (`chassis.cost + sum(parts.cost)`), đóng slot.
  - `getWorkstationResaleValue(workstation)` chuyển từ `preset.cost + sum(parts.cost)` sang `chassis.cost + sum(parts.cost)`.
  - `getWorkstationBaseMaintenance(workstation)` chuyển từ `preset.maintenance + sum(parts.maintenance)` sang `chassis.maintenance + sum(parts.maintenance)`.
  - `getMonthlyMaintenanceForSlot(company, slot)` tính `chassisMaintenance + sum(parts maintenance)`, nhân occupancy factor.

- **API Hardware Catalog**:
  - `getActiveChassis(company)` trả về Chassis đang active theo timeline.
  - `getActivePartsByCategory(company, category)` trả về part active theo category.
  - `getActivePartsByVendor(company, category, vendor)` trả về part active theo category + vendor.
  - `getDefaultPresetForChassis(chassisId)` trả về Preset mặc định.
  - `getVendorsByCategory(category)` trả về danh sách vendor của category.

- **Shop layout** (điều chỉnh trên UI hiện có):
  - `UI.showBuyWorkstationWindow` hiện hiển thị danh sách `WorkstationPreset`; chuyển thành hiển thị danh sách `WorkstationChassis`. Mỗi item hiển thị tên, mô tả, số slot, tier tối đa, giá, trạng thái availability.
  - Khi chọn Chassis, hiển thị tóm tắt Preset mặc định đi kèm (tên + linh kiện khởi điểm) để người chơi biết trước khi mua.
  - `UI.showWorkstationWindow` hiển thị thêm tên Chassis, số slot, tier tối đa, và danh sách linh kiện theo grid slot. Mỗi slot cho phép chọn category; nếu Chassis có nhiều slot cùng category thì hiển thị rõ ràng từng slot.
  - Khi nâng part, tab ngang chọn category, tab dọc chọn vendor; danh sách hiển thị part của vendor đó. Chỉ hiển thị part có `tier <= chassis.tierMax` và đang active.

- **Project Hardware Requirement** (refactor hàm `getHardwareStatus` hiện có):
  - `base` theo game size được điều chỉnh xuống để khớp timeline Chassis (ví dụ large/aaa thấp hơn hiện tại).
  - Feature bonus coefficient giảm so với thiết kế cũ.
  - `requiredTotal[category] = (base[category] + featureBonus[category]) * chassis.slots[category]`. Đây là **tổng tier cần đạt trên toàn bộ slot** của category.
  - `actualTotal[category] = sum(part.tier)` của các part đang lắp trong category đó.
  - Ví dụ: Chassis có 2 CPU slot, required CPU = 5 → cần tổng CPU tier ≥ 10.
  - `deficit[category] = max(0, requiredTotal - actualTotal)`.
  - `deficitScore = sum(deficit[category] * workItemWeight[category])`, giữ nguyên công thức penalty.

- **Workstation Effect**:
  - `speedPenalty = 0.08 * deficitScore + 0.06 * legacyScore`.
  - `outputPenalty = 0.10 * deficitScore + 0.08 * legacyScore`.
  - `bugMultiplier = 1 + 0.25 * deficitScore + 0.35 * legacyScore`.
  - `deficitScore = sum(deficit[category] * workItemWeight[category])`.
  - Áp dụng per-staff trong game development, engine creation, và research.

- **Maintenance balance**:
  - Maintenance của linh kiện giảm 25% so với thiết kế cũ.
  - Empty slot không tốn maintenance.
  - Vacant slot giảm 50% tổng maintenance.

- **Chassis rules**:
  - Chassis không thể thay xuống yếu hơn Chassis hiện tại.
  - Chassis không cần research; unlock theo cấp văn phòng và timeline.
  - Relocation tự động nâng player Chassis lên baseline tương ứng nếu cao hơn; staff Chassis không auto-upgrade.

- **Player baseline (relocation)**:
  - `applyPlayerBaselineForLevel` hiện dùng `PLAYER_BASELINE_PRESET_IDS`; chuyển sang `PLAYER_BASELINE_CHASSIS_IDS`.
  - Baseline nâng Chassis của slot 0 lên Chassis tương ứng cấp văn phòng nếu cao hơn, giữ nguyên part nào mạnh hơn baseline, và bổ sung thêm slot nếu Chassis mới có nhiều slot hơn.
  - Staff Chassis không auto-upgrade khi relocation.

- **Timeline news**:
  - Mở rộng `WorkstationService.getTimelineNewsEvents` để bao gồm Chassis release/discontinue cùng với PARTS/PRESETS hiện có.
  - `Media.createWorkstationTimelineNotification` cần phân biệt text cho Chassis release/warning.

- **Save version**:
  - Bump lên `10` để đánh dấu redesign, dù không hỗ trợ migration save cũ.

- **Current code touch points** (dựa trên phân tích source hiện tại):
  - `src/domain/workstation/workstation-service.js`: tách data Chassis/Preset, đổi API preset-only sang Chassis+Preset, refactor `getHardwareStatus` tính tổng tier, cập nhật maintenance/resale/baseline/news helpers.
  - `src/domain/models/company.js`: Workstation vẫn lưu theo slot; serialize/load cần đọc `chassisId` thay vì `presetId`.
  - `src/domain/models/character.js`: Workstation effect integration không đổi cách gọi, chỉ đổi kết quả từ `getHardwareStatus`.
  - `src/domain/simulation/general.js`: Maintenance integration không đổi; vẫn gọi `WorkstationService.getMonthlyMaintenance`.
  - `src/domain/simulation/media.js`: News integration không đổi; vẫn gọi `WorkstationService.getTimelineNewsEvents`.
  - `src/presentation/ui/company/staff.js`: `showBuyWorkstationWindow` chuyển sang Chassis list; `showWorkstationWindow` thêm Chassis info và grid slot; thêm "Upgrade All Staff" shortcut.
  - `src/presentation/visuals/visuals-manager.js`: `refreshHiringButtons` và `createHireButton` vẫn giữ luồng "Buy Workstation → Fill Position"; chỉ đổi label/icon nếu cần; thêm readiness badge trên nút slot.

- **Modules cần build/modify**:
  1. **Hardware Catalog Module** — deep module: dữ liệu Chassis, Preset, Part, Vendor; lọc active/discontinued; lookup tier/max slot.
  2. **Workstation State Module** — deep module: slot state, mua Chassis, nâng part, resale, maintenance, migration helper.
  3. **Workstation Effect Module** — deep module: requirement, deficit per-staff, speed/output/bug modifiers.
  4. **Shop UI Module** — presentation: tab category + vendor, chọn Chassis/Preset/Part.
  5. **Workstation Detail UI Module** — presentation: grid slot, upgrade flow, maintenance, readiness indicator.
  6. **Timeline News Module** — adapter: mở rộng news system hiện có cho Chassis.
  7. **Persistence Integration** — adapter: save/load Workstation với Chassis.
  8. **Hiring/Visual Integration** — adapter: giữ luồng slot mua Workstation trước khi hire.

## Testing Decisions

- Test **tất cả các module** đã liệt kê.
- Chỉ test **external behavior** và **player-visible rules**, không test private helper.
- **Hardware Catalog Module**: test active filtering, tier lookup, vendor grouping, discontinued part availability.
- **Workstation State Module**: test mua Chassis, nâng part tự resale, bán vacant, maintenance tính đúng, guard không bán player/occupied/searching.
- **Workstation Effect Module**: test requirement theo tổng tier (đặc biệt Chassis có nhiều slot cùng category), deficit per-staff, soft penalty không hard-gate, engine/research/training/vacation/idle scope.
- **Shop UI Module**: smoke test tab category/vendor, Chassis selection, Part upgrade list.
- **Workstation Detail UI Module**: smoke test grid slot, maintenance label, readiness indicator.
- **Timeline News Module**: test Chassis news xuất hiện đúng tuần, warning trước discontinue.
- **Persistence Integration**: test save/load Workstation với chassisId, normalize thiếu field.
- **Hiring/Visual Integration**: test slot mua Workstation trước khi hire, giới hạn level 2/3/4.
- Prior art: `tests/unit/workstation-*.test.js` hiện có.

## Out of Scope

- Full PC building simulator: motherboard sockets, PSU, cooling, thermal throttling, cable compatibility.
- Random part failure, repair buttons, warranty systems.
- Driver bugs, chip shortage events, dynamic market pricing.
- Loose part inventory, manual salvage, second-hand shop.
- Unique image asset cho mỗi model.
- Runtime Lucide framework, React/Vue icon packages, hoặc load assets từ `node_modules`.
- Mod dependency cho UI hoặc gameplay.
- Multiplayer, cloud sync, hoặc legal review cho tên phần cứng thật.
- Migration save cũ từ preset-only sang Chassis+Preset.

## Further Notes

- Catalog target: ~70–90 `HardwarePart`, ~8–12 `WorkstationChassis`, mỗi Chassis 1 preset mặc định.
- Vendor gợi ý: CPU (Intel, AMD), RAM (Kingston, Corsair, Crucial), GPU (NVIDIA, AMD/ATI, 3dfx), Storage (Seagate, Western Digital, Samsung).
- Chassis slot allocation và max tier đã chốt trong `CONTEXT.md`.
- Base `PROJECT_SIZE_REQUIREMENTS` và feature bonus coefficient cần điều chỉnh để khớp.
- Key refactor risks cần test kỹ:
  - `getHardwareStatus` chuyển từ per-category tier sang tổng tier có thể làm thay đổi cảm giác penalty đáng kể; cần điều chỉnh `PROJECT_SIZE_REQUIREMENTS` và/hoặc coefficients nếu test cho thấy quá nhẹ/quá nặng.
  - Chuyển maintenance từ `preset.maintenance` sang `chassis.maintenance` có thể thay đổi cash flow của các preset hiện có; cần balance lại giá trị Chassis maintenance.
  - Chuyển resale từ `preset.cost` sang `chassis.cost` có thể làm giá bán lại khác biệt; cần đảm bảo resale 50% vẫn hợp lý.
  - UI hiện có render category list dạng cột; cần đảm bảo grid slot hiển thị đúng khi Chassis có nhiều slot cùng category (ví dụ 2 CPU, 3 RAM).
- Sau khi triển khai, cần chạy `npm run docs:runtime-map` và `npm run docs:runtime-map:check` nếu thêm/xóa/đổi vị trí file runtime.
- Build và test đầy đủ trước khi đánh dấu issue done.

## Comments

- Redesign được chốt qua grill-with-docs: tách Chassis/Preset, catalog mở rộng, shop category/vendor, requirement tổng tier, maintenance giảm 25%, không migration save cũ.
