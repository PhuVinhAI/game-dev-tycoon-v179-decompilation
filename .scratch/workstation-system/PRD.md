# PRD: Hệ thống Workstation và nâng cấp phần cứng

Status: ready-for-agent
Created: 2026-06-13
Issue tracker: local markdown
Feature slug: workstation-system

## Problem Statement

Người chơi muốn Game Dev Tycoon đi rõ hơn theo hướng studio công nghệ, không chỉ là vòng lặp làm game và thuê nhân viên. Hiện tại máy tính trong văn phòng chủ yếu là hình ảnh nền của slot nhân viên, nên việc studio lớn dần chưa tạo cảm giác phải đầu tư hạ tầng thật sự.

Người chơi muốn mua máy trạm trước, rồi mới dùng máy đó để mở vị trí tuyển nhân viên. Sau đó người chơi có thể nâng CPU, RAM, GPU và Storage của từng máy để tăng hiệu quả làm việc, đáp ứng dự án lớn hơn, và tránh bị lỗi thời theo timeline công nghệ. Hệ thống này phải là core gameplay, không phải mod phụ, và UI phải ăn theo visual language của TAG_Mod nhưng không phụ thuộc vào TAG_Mod.

## Solution

Thêm hệ thống Workstation vào core. Mỗi Workstation là một máy trạm theo slot trong Company: slot `0` là máy của player, slot `1..6` là máy nhân viên theo cấp văn phòng. Người chơi mua một WorkstationPreset để mở một WorkstationSlot trước khi tuyển nhân viên vào vị trí đó. Sau khi có máy, người chơi có thể nâng từng HardwarePart gồm CPU, RAM, GPU và Storage.

Workstation tác động đến phát triển game, tạo engine và research bằng bốn hướng: tốc độ, output, độ ổn định/bug và khả năng đáp ứng Project Hardware Requirement. Requirement dự án dựa chủ yếu trên game size và feature đã chọn, kiểm tra theo từng người đang làm phần việc liên quan. Nếu Workstation yếu hơn requirement, game không hard-gate người chơi, nhưng áp soft penalty: làm chậm hơn, tạo ít điểm hơn và có nguy cơ bug cao hơn.

Cửa hàng linh kiện chỉ bán HardwarePart đang active theo Hardware Timeline. Linh kiện đã discontinued biến khỏi shop giống platform rời thị trường, nhưng Workstation đang dùng linh kiện đó vẫn load và vẫn chạy được. Nếu linh kiện cũ không còn phù hợp requirement hiện đại, penalty phải mạnh hơn để người chơi có động lực nâng cấp.

UI Workstation là UI core duy nhất. Nó dùng style gần TAG_Mod, dùng SVG tĩnh copy vào core từ Lucide cho các biểu tượng như CPU, RAM, GPU, Storage, Workstation, upgrade, sell và warning. Không load Lucide runtime/framework, không lấy icon từ TAG_Mod, và TAG_Mod chỉ cần chỉnh nếu override hiện có làm hỏng UI Workstation.

## User Stories

1. As a player, I want to buy a Workstation before hiring staff into a slot, so that staff growth feels tied to real studio infrastructure.
2. As a player, I want my own player Workstation to exist from the start, so that the system applies consistently to player and staff work.
3. As a player, I want each staff slot to show whether it has a Workstation, so that I understand why I can or cannot hire into that position.
4. As a player, I want empty staff positions to show a buy Workstation flow before the hire flow, so that slot expansion has a clear sequence.
5. As a player, I want the existing Staff Management unlock to still matter, so that buying a Workstation does not bypass hiring progression.
6. As a player, I want office level limits to still matter, so that early offices cannot open late-game staff capacity too early.
7. As a player, I want level 2 and level 3 offices to support staff Workstation slots `1..4`, so that mid-game hiring capacity remains familiar.
8. As a player, I want level 4 offices to support staff Workstation slots `1..6`, so that the large office adds room for more machines and staff.
9. As a player, I want to choose a WorkstationPreset when opening a slot, so that I can decide between cheap, balanced and stronger starting machines.
10. As a player, I want WorkstationPresets to contain default CPU, RAM, GPU and Storage, so that buying a machine is understandable without picking every part from scratch.
11. As a player, I want to upgrade CPU independently, so that compute-heavy work can improve without replacing the whole machine.
12. As a player, I want to upgrade RAM independently, so that larger projects and heavier features feel like they need more memory.
13. As a player, I want to upgrade GPU independently, so that visual-heavy projects and advanced tech have an infrastructure cost.
14. As a player, I want to upgrade Storage independently, so that older HDD-style setups can fall behind newer SSD/NVMe-style setups.
15. As a player, I want replaced parts to auto-resell, so that upgrades stay fast and do not require managing a loose parts inventory.
16. As a player, I want the upgrade price to show net cost after resale, so that I can judge whether I can afford it.
17. As a player, I want purchases to require enough cash, so that hardware remains an economic decision.
18. As a player, I want hardware upgrades to affect development speed, so that better machines visibly save project time.
19. As a player, I want hardware upgrades to affect generated output, so that better machines help produce stronger design/technology work.
20. As a player, I want weak hardware to increase bug pressure, so that underpowered machines feel risky without blocking me.
21. As a player, I want hardware requirement to be soft, so that I can still start an ambitious project if I accept the penalty.
22. As a player, I want requirement checks to happen per staff member, so that one weak machine creates a specific weakness instead of being hidden in a team average.
23. As a player, I want game size to influence Project Hardware Requirement, so that bigger projects naturally need better machines.
24. As a player, I want selected features to influence Project Hardware Requirement, so that tech-heavy feature choices have infrastructure consequences.
25. As a player, I want Workstations to affect game development, so that the core project loop benefits from hardware investment.
26. As a player, I want Workstations to affect engine creation, so that building better engines also needs studio infrastructure.
27. As a player, I want Workstations to affect research, so that the broader technology direction is supported by the same system.
28. As a player, I do not want Workstations to affect training, so that training remains a staff-growth system.
29. As a player, I do not want Workstations to affect vacation or idle time, so that passive states do not become confusing.
30. As a player, I want new hardware generations to appear over time, so that the shop feels tied to technology progress.
31. As a player, I want old parts to disappear from the shop after they are discontinued, so that the catalog does not become cluttered.
32. As a player, I want discontinued installed parts to keep working, so that old saves and old machines are not broken.
33. As a player, I want outdated parts to create stronger penalties on modern work, so that keeping legacy machines has a real cost.
34. As a player, I want simple news when a new hardware generation appears, so that I notice upgrades without constantly checking the shop.
35. As a player, I want warning news before important parts leave the shop, so that discontinuation feels fair.
36. As a player, I want a vacant Workstation to remain after firing a staff member, so that I can reuse the slot for a later hire.
37. As a player, I want to sell a vacant Workstation, so that I can recover value from unused infrastructure.
38. As a player, I do not want to sell the player Workstation, so that the player always has a valid machine.
39. As a player, I do not want to sell an occupied Workstation, so that I cannot accidentally break an active employee.
40. As a player, I do not want to sell a Workstation while a hiring search is tied to that slot, so that hiring state remains consistent.
41. As a player, I want occupied Workstations to have full monthly maintenance, so that larger studios have higher running costs.
42. As a player, I want vacant Workstations to have reduced monthly maintenance, so that empty infrastructure still costs something but is less punishing.
43. As a player, I want the player Workstation baseline to improve when moving offices, so that the move includes a reasonable minimum machine for the player.
44. As a player, I want player baseline upgrades to avoid downgrading manually upgraded parts, so that prior investment is respected.
45. As a player, I do not want staff machines to auto-upgrade when moving offices, so that staff hardware investment remains my decision.
46. As a player, I want old saves to receive default Workstations without cash cost, so that existing playthroughs can continue.
47. As a player, I want existing staff in old saves to receive valid Workstations, so that every active staff member has a machine after migration.
48. As a player, I want Workstations stored by slot rather than by Character, so that firing, hiring and office layout stay predictable.
49. As a player, I want the UI to look like it belongs with the richer TAG_Mod-style interface, so that the new core feature does not feel visually bolted on.
50. As a player, I want hardware icons to be clear even without part images, so that CPU/RAM/GPU/Storage are readable at a glance.
51. As a player, I want real hardware-style names for local play, so that the timeline feels like a recognizable technology era.
52. As a player, I do not need every model to have a unique image, so that the MVP can ship using icons and text instead of a large asset hunt.
53. As a maintainer, I want the feature to be core runtime code, so that it updates with core and does not depend on mod enablement.
54. As a maintainer, I want the runtime implementation to follow legacy global script constraints, so that it does not disrupt current load order.
55. As a maintainer, I want a catalog around 40-50 HardwarePart and 8-10 WorkstationPreset, so that the first slice is big enough to balance but not exhaustive.
56. As a maintainer, I want the catalog stats to be gameplay-balanced rather than benchmark-accurate, so that real names do not force fragile real-world simulation.
57. As a maintainer, I want the UI entry to come from office slots and existing staff/PC surfaces, so that the player discovers the system in the hiring workflow.
58. As a maintainer, I want TAG_Mod only touched if it breaks the new core UI, so that the gameplay feature stays independent.

## Implementation Decisions

- Workstation is a core feature, not a mod. It must live in the core runtime and update with the core game.
- The canonical domain term is `Workstation`. Do not call this `Hardware lab`; that term remains reserved for the late-game console hardware lab.
- A `Workstation` belongs to a slot in `Company`, not to a `Character`. The character only refers to its slot, then the simulation resolves the Workstation from Company state.
- Slot `0` is always the player Workstation. Staff slots use `1..6`.
- The player Workstation exists from the start of a new game.
- Level 2 and level 3 offices can open staff Workstation slots `1..4`.
- Level 4 offices can open staff Workstation slots `1..6`.
- Staff Management, existing hiring requirements and office capacity remain gates. Buying a Workstation opens a work position, but does not bypass training/hiring progression.
- The hire UI sequence changes from "empty slot -> hire" to "empty slot -> buy Workstation -> hire".
- Source review note: the current office visual flow renders one button for the first available staff slot, not a full grid of empty slots. The MVP should preserve that rhythm: the first available slot shows a buy Workstation action; once bought, the same slot can show the existing hire/search action.
- Source review note: `Company.maxStaff` is the existing hiring cap. WorkstationSlot state should not replace or inflate `maxStaff`; it should only decide whether a currently eligible empty slot has a machine before hiring can begin.
- A Workstation is opened by buying a `WorkstationPreset`. Presets are complete machines with default CPU, RAM, GPU and Storage.
- After purchase, each HardwarePart can be upgraded independently.
- HardwarePart categories in the MVP are CPU, RAM, GPU and Storage.
- HardwarePart data includes gameplay stats, cost, maintenance, release timing, discontinue timing and category.
- WorkstationPreset data includes a preset name, default parts, price/cost treatment, unlock/timeline rule and intended tier.
- The initial catalog target is about 40-50 HardwarePart and 8-10 WorkstationPreset.
- Real hardware company/model names may be used because this is local-only play. Stats are gameplay values, not benchmark claims.
- The shop only lists active HardwarePart and active WorkstationPreset entries for the current in-game date.
- Discontinued HardwarePart entries disappear from shop but remain valid if already installed or loaded from save.
- There is no second-hand market or historical catalog in the first vertical slice.
- Replacing a part auto-resells the old part. There is no loose part inventory in the first vertical slice.
- Upgrade affordability is based on net cost after automatic resale. If net cost is higher than available cash, the upgrade cannot be purchased.
- Selling a vacant Workstation returns remaining value and closes that slot.
- The player Workstation cannot be sold.
- An occupied Workstation cannot be sold.
- A Workstation attached to an active staff search cannot be sold.
- Workstations persist when staff are fired. The vacant Workstation can be reused by a future hire.
- Workstation maintenance is a passive monthly cost.
- Source review note: monthly studio costs already pass through the weekly simulation at the first week of each month. Workstation maintenance should integrate with that monthly cost path and use normal cash/cash-log behavior.
- Occupied Workstations charge full maintenance.
- Vacant Workstations charge reduced maintenance.
- The first vertical slice does not include active repair, random hardware failure, PSU, cooling, socket/mainboard compatibility, driver incidents, chip shortages or price market events.
- Player Workstation Baseline upgrades when the player moves to a higher office tier. This is treated as included in the relocation cost.
- Player baseline upgrade must not downgrade any part the player already upgraded beyond the new baseline.
- Staff Workstations do not auto-upgrade during office relocation.
- When moving office, existing staff Workstations stay mapped to their corresponding slots.
- When level 4 opens slots `5..6`, those slots start closed until the player buys Workstations for them.
- Save migration must create default Workstations for old saves without Workstation data.
- Save migration gives default Workstations to the player and existing staff at no cash cost.
- Save migration should bump the save version and still load defensively if a Workstation field is missing.
- The Workstation effect applies to game development, engine creation and research.
- The Workstation effect does not apply to training, vacation or idle states.
- Full Workstation effects in the first slice are speed, output, stability/bugs and Project Hardware Requirement.
- Project Hardware Requirement is derived mainly from game size and selected features.
- Requirement checks happen per staff member doing relevant work, not as a hidden team average.
- Source review note: game work currently calculates per-character feature totals, engine work ticks per character, and research progress ticks per character. The Workstation effect should be introduced through those per-character work paths instead of a single company-wide multiplier.
- Underpowered Workstations never hard-gate starting a project or selecting a feature.
- Hardware Soft Penalty reduces speed/output and increases bug pressure when the relevant Workstation is below requirement.
- Legacy Hardware In Use should carry stronger penalty when the part is discontinued and materially below modern requirement.
- Hardware Timeline is independent of platform catalog, but can use similar "available until/unavailable after" semantics from the player's perspective.
- Hardware Timeline News should announce new generations and upcoming discontinue events in a simple way.
- UI Workstation entry should be available from empty office slots and from existing staff/player Workstation surfaces.
- The MVP does not need a separate main menu item for the Cửa hàng linh kiện.
- UI is a single core UI with TAG_Mod-style visual language. Do not build a vanilla placeholder UI plus later skin path.
- Lucide is used only as a source for static SVG icons copied into core assets. Do not load Lucide as a runtime framework.
- Core Workstation Icons should cover at least Workstation/PC, CPU, RAM, GPU, Storage, upgrade, sell, warning and confirm/cancel actions.
- TAG_Mod is not a dependency of the Workstation feature. Modify TAG_Mod only if existing overrides break or hide Workstation UI.
- Runtime code must follow the existing legacy global script style: namespace/global functions, `var`, IIFE patterns where appropriate, and current load order conventions.
- Do not introduce ESM, runtime imports/exports, modern framework dependencies or runtime paths into `node_modules`.
- Prefer deep, testable modules with small public interfaces:
  - Hardware catalog/timeline module: owns HardwarePart, WorkstationPreset, active shop filtering, release/discontinue lookup and legacy part lookup.
  - Workstation state/service module: owns slot state, purchase, upgrade, resale, maintenance, vacancy rules, player baseline and migration helpers.
  - Workstation effect module: owns requirement calculation, per-staff comparison, speed/output/stability modifiers and outdated penalty rules.
  - Persistence integration: serializes Company Workstations, migrates old saves and defensively normalizes missing or discontinued part references.
  - Hiring/visual integration: changes slot flow so Workstation purchase precedes hiring while preserving Staff Management and office limits.
  - UI module: renders Workstation detail, preset purchase, part upgrade, sell/vacant state and warning states in TAG_Mod-style core UI.
  - Timeline news integration: emits simple news for new active hardware and upcoming discontinued hardware.

## Testing Decisions

- Tests should target external behavior and player-visible rules, not private helper implementation details.
- Add tests around new-game initialization: player slot `0` exists with the correct baseline Workstation.
- Add tests around save migration: old saves without Workstations receive player and existing staff Workstations without cash cost.
- Add tests around defensive load: saves referencing discontinued parts still load and preserve installed hardware.
- Add tests around slot purchase: staff slot cannot proceed to hire before a Workstation is bought.
- Add tests around gate preservation: Workstation purchase does not bypass Staff Management, hiring limits or office capacity.
- Add tests around office levels: level 2/3 allow staff slots `1..4`, level 4 allows `1..6`, and slots `5..6` are not auto-opened.
- Add tests around firing staff: the Workstation remains vacant and reusable.
- Add tests around selling Workstations: vacant staff Workstation can be sold; player, occupied and searching slots cannot be sold.
- Add tests around office relocation: player baseline upgrades without downgrading stronger parts; staff machines remain unchanged.
- Add tests around shop filtering: active parts appear, discontinued parts do not appear, installed discontinued parts remain visible on the Workstation.
- Add tests around purchase economy: upgrade uses net cost after resale and fails when available cash is too low.
- Add tests around monthly maintenance: occupied machines charge full maintenance and vacant machines charge reduced maintenance.
- Add tests around Project Hardware Requirement: requirement scales with game size and selected features.
- Add tests around soft penalty: underpowered per-staff Workstation reduces speed/output and increases bug pressure without blocking project start.
- Add tests around activity scope: Workstation modifiers apply to game development, engine creation and research, and do not apply to training, vacation or idle.
- Add UI smoke tests for the core Workstation UI: empty slot purchase, occupied slot detail, part upgrade, discontinued warning and sell-vacant flow.
- Add a compatibility smoke test with TAG_Mod enabled if TAG_Mod currently overrides shared UI containers, CSS or dialog behavior used by Workstation UI.
- Prefer focused unit-style tests for catalog/timeline, state/service and effect modules because those modules should be deterministic and isolated.
- Prefer integration-style tests for persistence, hiring slot flow, monthly maintenance and simulation effects because those involve existing core systems.

## Out of Scope

- Full PC building simulator behavior: motherboard sockets, PSU, cooling, case airflow, thermal throttling and cable/build compatibility.
- Random part failure, repair buttons, warranty systems or active maintenance minigames.
- Driver bugs, chip shortage events, dynamic market pricing or temporary supply constraints.
- Loose part inventory, manual salvage, second-hand shop or historical catalog browsing.
- Unique image asset for every hardware model.
- Runtime Lucide framework integration, React/Vue icon packages, or loading assets directly from `node_modules`.
- Making TAG_Mod a dependency of Workstation gameplay.
- Reworking Hardware lab or console lab systems.
- Replacing staff skill progression with hardware stats.
- Hard-gating project start based on hardware.
- Accurate real-world benchmark simulation.
- Multiplayer, cloud sync or sharing-safe legal review for real hardware names.

## Further Notes

- The feature should feel like "studio infrastructure progression", not a separate hardware-management game.
- The MVP intentionally avoids requiring part images. Static SVG icons are enough for clarity and keep asset scope small.
- The most important first implementation slice is the vertical path: buy Workstation for a slot, hire into it, upgrade one or more parts, see maintenance and soft project effects, then preserve it through save/load.
- The UI should make current status readable: installed parts, active/discontinued state, requirement warning, net upgrade cost, maintenance and whether the slot is vacant or occupied.
- Balance should start conservative. Hardware should matter enough that outdated machines are noticeable, but staff skill, topic/genre fit and existing game systems should remain important.
- Before implementing runtime code, read the runtime source map and build parts list, then update load order documentation if new runtime files are added.

## Implementation notes

Issue 01 hoàn tất phần nền persistence: Workstation được lưu theo slot trong `Company`, ván mới có slot `0`, save cũ version `8` được migrate lên version `9` với máy mặc định cho player và staff hiện có mà không đổi tiền/lương/stat/slot nhân sự.

Files created:

- `src/domain/workstation/workstation-service.js` - service nền cho preset/part mặc định, normalize Workstation theo slot, serialize và migration helper.
- `tests/unit/workstation-save-foundation.test.js` - test hành vi cho ván mới, round-trip save/load, migration save cũ và fallback dữ liệu thiếu.

Files modified:

- `src/core/game-manager.js` - bump save version lên `9`.
- `src/domain/models/company.js` - tích hợp `workstations` vào constructor, load và save của Company.
- `src/persistence/savegame-migrator.js` - thêm migration `8 → 9`.
- `build/parts.json` - thêm file Workstation runtime theo đúng load order.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `.scratch/workstation-system/issues/01-workstation-save-foundation.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 01.
- `tests/parity/source-parity.test.js` - theo dõi file runtime mới trong source parity.
- `tests/parity/game-manager-native-parity.test.js` - cập nhật test save version mới.
- `tests/parity/models-simulation-p3-parity.test.js` - nạp service mới trước Company trong test refactor.
- `tests/parity/persistence-core-parity.test.js` - cập nhật migration/converter test cho version `9`.

Files deleted:

- Không có.

Issue 02 hoàn tất flow mua Workstation trước khi tuyển nhân viên: nút slot trống đầu tiên giữ gate Staff Management, dùng slot hợp lệ theo level văn phòng, mở dialog mua preset nếu slot chưa có máy, sau khi mua thì cùng slot chuyển về luồng tìm/tuyển nhân viên hiện có. Workstation trống được vẽ bằng asset PC hiện có và staff search đang chạy khóa action slot tương ứng.

Files created:

- `tests/unit/workstation-hiring-flow.test.js` - test acceptance cho Staff Management gate, giới hạn slot level 2/3/4, mua preset đủ/thiếu tiền, khóa staff search và smoke UI buy-to-hire.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm preset có giá, helper slot hợp lệ, kiểm tra/mua Workstation theo slot và guard cash/capacity/staff search.
- `src/presentation/ui/company/staff.js` - thêm modal mua WorkstationPreset, xử lý thiếu tiền, trừ cash log và sync occupancy sau khi thuê.
- `src/presentation/visuals/visuals-manager.js` - đổi nút vị trí trống sang mua Workstation khi cần, khóa trạng thái searching và vẽ máy cho Workstation trống.
- `game/defaultBrowser.html` - thêm template dialog mua Workstation.
- `game/css/layout.css` - thêm style cho nút mua Workstation và danh sách preset.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map cho API/UI Workstation mới.
- `.scratch/workstation-system/issues/02-buy-workstation-before-hiring.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 02.

Files deleted:

- Không có.

Issue 03 hoàn tất vòng đời Workstation trống sau sa thải, bán lại và tái sử dụng: Workstation được giữ theo slot khi nhân viên rời công ty, slot vacant có thể tuyển lại không tạo máy trùng hoặc chuyển ownership sang Character, và người chơi có thể bán Workstation vacant để nhận lại 50% giá trị hiện có. Guard bán chặn Workstation player slot `0`, Workstation occupied và slot đang có staff search.

Files created:

- Không có.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm helper occupancy, mark vacant, tính resale value, guard bán và thao tác bán Workstation theo slot.
- `src/domain/models/character.js` - khi sa thải nhân viên, đánh dấu Workstation slot cũ là vacant trước khi cập nhật visual.
- `src/presentation/visuals/visuals-manager.js` - giữ ảnh máy khi sa thải nếu slot còn Workstation, thêm nút bán cho Workstation vacant và refresh nút slot sau khi bán.
- `game/css/layout.css` - thêm style cho nút bán Workstation nhỏ trên nút slot.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau khi thêm API Workstation mới.
- `tests/unit/workstation-hiring-flow.test.js` - bổ sung test acceptance cho sa thải, tái tuyển, bán slot vacant, guard không bán được và UI smoke vacant/occupied/searching.
- `.scratch/workstation-system/issues/03-vacant-workstation-resale-and-reuse.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 03.

Files deleted:

- Không có.

Issue 04 hoàn tất luồng xem và nâng cấp CPU/RAM/GPU/Storage cho từng Workstation: người chơi mở detail từ slot có máy hoặc context menu nhân vật, xem part đang gắn, chọn part đang bán theo category, thấy giá mới/resale/net cost và nâng cấp nếu đủ tiền. Upgrade tự resale part cũ, trừ đúng net cost, ghi cash log và lưu/load giữ part mới; không tạo loose part inventory. Icon category là SVG tĩnh copy từ `lucide-static` trong `node_modules` vào core asset, runtime không load Lucide framework và không phụ thuộc TAG_Mod.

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

Issue 05 hoàn tất Hardware Timeline cho shop và tin tức công nghệ: catalog mở rộng lên 48 HardwarePart chia đều CPU/RAM/GPU/Storage và 9 WorkstationPreset theo tier, mỗi entry có release/discontinue theo lịch trong game. Shop preset/part chỉ trả về entry active tại tuần hiện tại; entry discontinued vẫn được normalize/load nếu đang lắp trong Workstation, vẫn hiển thị trong detail là `Discontinued · Legacy installed` và không bị tự thay bằng part khác. Media phát `Hardware News` khi thế hệ quan trọng mở bán và cảnh báo trước 8 tuần khi entry quan trọng sắp rời shop. Dữ liệu balance có comment rõ đây là stat gameplay, không phải benchmark thật.

Files created:

- `tests/unit/workstation-timeline-shop-news.test.js` - test acceptance cho catalog/timeline, active filtering, discontinued filtering, legacy installed load/UI và news timing.

Files modified:

- `src/domain/workstation/workstation-service.js` - mở rộng catalog, thêm release/discontinue, lọc active, trạng thái availability, legacy installed helper và timeline news event helper.
- `src/domain/simulation/media.js` - tích hợp Workstation timeline news vào luồng Media hằng tuần và tạo notification release/warning.
- `src/presentation/ui/company/staff.js` - hiển thị trạng thái active/discontinued/legacy installed trong preset/detail Workstation.
- `src/presentation/visuals/visuals-manager.js` - đánh dấu nút slot có Workstation đang dùng part legacy discontinued.
- `game/css/layout.css` - thêm style cho badge trạng thái Workstation và cảnh báo legacy.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau thay đổi runtime.
- `.scratch/workstation-system/issues/05-hardware-timeline-shop-news.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 05.

Files deleted:

- Không có.

Issue 06 hoàn tất chi phí duy trì Workstation theo tháng: mỗi máy tính maintenance từ preset Workstation và các HardwarePart đang gắn; slot occupied, gồm slot player `0`, tính full maintenance; slot vacant tính reduced maintenance 50%. Maintenance được cộng vào `General.getMonthlyCosts`, trừ trong luồng `General.payMonthlyCosts`, ghi cash log riêng `Workstation maintenance`, không tạo NaN và vẫn cộng vào `currentGame.costs` khi đang phát triển game. UI Workstation detail hiển thị maintenance dự kiến theo tháng cho máy đang xem.

Files created:

- `tests/unit/workstation-monthly-maintenance.test.js` - test acceptance cho full/reduced maintenance, player slot, bán máy trống, cash log, game costs và UI detail maintenance.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm maintenance nền cho preset, hệ số vacant 50%, helper tính maintenance theo slot và tổng maintenance tháng.
- `src/domain/simulation/general.js` - tách base monthly cost, cộng Workstation maintenance vào monthly costs và ghi cash log maintenance riêng.
- `src/presentation/ui/company/staff.js` - hiển thị maintenance dự kiến trong dialog Workstation detail.
- `game/defaultBrowser.html` - thêm placeholder `workstationMaintenanceLabel` trong dialog Workstation.
- `game/css/layout.css` - thêm style cho label maintenance trong Workstation detail.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau khi thêm API Workstation/General mới.
- `.scratch/workstation-system/issues/06-monthly-workstation-maintenance.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 06.

Files deleted:

- Không có.

Issue 07 hoàn tất baseline Workstation của player theo cấp văn phòng: ván mới vẫn có slot `0` baseline level 1, khi chuyển lên level 2/3/4 thì slot `0` được nâng tối thiểu theo preset baseline tương ứng và được áp trước khi lưu mốc `L2`/`L3`/`L4`. Baseline chỉ nâng part yếu hơn, giữ nguyên part player đã nâng mạnh hơn, không đụng Workstation staff hiện có và không tự tạo slot staff `5..6` khi lên level 4.

Files created:

- `tests/unit/workstation-office-relocation.test.js` - test acceptance cho baseline level 1, relocation level 2/3/4, save mốc relocation, chống downgrade và staff không auto-upgrade.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm baseline preset theo cấp văn phòng và API `applyPlayerBaselineForLevel` để nâng slot player tối thiểu mà không downgrade part mạnh hơn.
- `src/domain/content/decisions/milestones.js` - áp player baseline trong các completion chuyển văn phòng level 2/3/4 trước khi lưu save mốc level.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau khi thêm API Workstation và dependency relocation mới.
- `.scratch/workstation-system/issues/07-player-baseline-office-relocation.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 07.

Files deleted:

- Không có.

Issue 08 hoàn tất Project Hardware Requirement và soft penalty cho game development: requirement lấy nền từ game size, cộng thêm nhu cầu theo selected/current features, so sánh theo từng staff member và work item thay vì team average. Workstation thiếu tier hoặc part legacy discontinued quá xa requirement sẽ giảm progress/output D/T/R của nhân vật đó và tăng bug pressure, nhưng UI chỉ cảnh báo rủi ro chứ không khóa chọn feature hoặc bắt đầu dự án.

Files created:

- `tests/unit/workstation-project-soft-penalty.test.js` - test acceptance cho requirement theo size/feature, cảnh báo không hard-gate, penalty per-staff, output/progress thấp hơn, bug pressure cao hơn và skill vẫn còn tác dụng.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm Project Hardware Requirement, trọng số feature/work item, status per-staff, modifier soft penalty và cảnh báo Workstation underpowered.
- `src/domain/models/character.js` - áp modifier Workstation vào game development path: progress, output design/technology/research, bug fixing và bug pressure theo từng nhân vật.
- `src/presentation/ui/develop/features.js` - thêm helper cập nhật cảnh báo Workstation trong stage feature selection khi người chơi đổi feature/focus.
- `src/presentation/ui/develop/game-definition.js` - thêm fallback helper và hiển thị cảnh báo Workstation trong màn feature selection của game definition.
- `game/defaultBrowser.html` - thêm placeholder `.workstationProjectWarning` cho game definition và stage feature dialog.
- `game/css/layout.css` - thêm style cảnh báo Workstation trong project UI.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map cho API/UI Workstation mới.
- `.scratch/workstation-system/issues/08-game-dev-hardware-requirement-soft-penalty.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 08.

Files deleted:

- Không có.

Issue 09 hoàn tất effect Workstation cho tạo engine và research, đồng thời polish UI core để tự đứng vững khi không có TAG_Mod. Engine creation lấy speed/output modifier theo Workstation của từng nhân vật và áp thêm output factor khi tính efficiency từng engine part. Research thường lấy progress/output modifier theo Workstation của nhân vật, cộng thêm XP output nhỏ khi item có `showXPGain`, nhưng training, vacation và idle không nhận bonus hoặc penalty. UI Workstation được namespace rõ trong core CSS, bổ sung icon action tĩnh và có smoke test chống phụ thuộc TAG_Mod/Lucide/runtime `node_modules`.

Files created:

- `game/images/workstation/icon_cancel.svg` - icon hủy tĩnh cho action Workstation trong core asset.
- `game/images/workstation/icon_confirm.svg` - icon xác nhận tĩnh cho action Workstation trong core asset.
- `game/images/workstation/icon_sell.svg` - icon bán tĩnh cho action bán Workstation vacant.
- `tests/unit/workstation-engine-research-effects.test.js` - test acceptance cho engine/research effect, training/vacation/idle không bị ảnh hưởng và smoke UI/core asset/dependency.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm requirement/status/modifier riêng cho engine và research, dùng so sánh Workstation theo slot từng staff.
- `src/domain/models/character.js` - áp Workstation modifier vào `_doEngineWork` và `_doResearch`, giữ training/vacation/idle ngoài phạm vi effect.
- `src/core/game-manager.js` - áp output factor vào engine part efficiency và research XP output khi hoàn tất.
- `game/defaultBrowser.html` - thêm class action button cho Buy/Upgrade Workstation để UI core style nhất quán.
- `game/css/layout.css` - namespace style Workstation dialog/button/icon và chống override shared selector từ TAG_Mod làm vỡ core UI.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau thay đổi runtime.
- `.scratch/workstation-system/issues/09-engine-research-effects-and-core-ui-polish.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 09.

Files deleted:

- Không có.
