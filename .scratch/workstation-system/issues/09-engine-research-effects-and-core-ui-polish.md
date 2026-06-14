# Issue 09: Workstation effect cho engine/research và hoàn thiện UI core

Status: done
Type: AFK
User stories covered: 26, 27, 28, 29, 49, 50, 53, 58

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Mở rộng Workstation effect sang tạo engine và research, đồng thời hoàn thiện UI Workstation bằng hệ UI có sẵn của core với SVG tĩnh copy vào core. Workstation không ảnh hưởng training, vacation hoặc idle. UI phải đứng độc lập trong core, không phụ thuộc bất kỳ mod nào và không load Lucide runtime.

Lát cắt này là bước hoàn thiện vertical slice: cùng một Workstation đã mua/nâng cấp có tác động nhất quán trên game dev, engine creation và research, đồng thời giao diện đủ sạch để dùng lâu dài.

## Acceptance criteria

- [x] Engine creation dùng Workstation của từng staff member để điều chỉnh speed/output phù hợp.
- [x] Research dùng Workstation của từng staff member để điều chỉnh progress/output phù hợp.
- [x] Training không nhận bonus hoặc penalty từ Workstation.
- [x] Vacation và idle không nhận bonus hoặc penalty từ Workstation.
- [x] UI Workstation dùng hệ UI có sẵn của core: layout, màu, trạng thái warning, button và panel nhất quán.
- [x] SVG tĩnh cho Workstation/PC, CPU, RAM, GPU, Storage, upgrade, sell, warning và confirm/cancel nằm trong core assets.
- [x] Không có runtime dependency vào bất kỳ mod nào, mod global, Lucide framework hoặc `node_modules`.
- [x] Workstation UI vẫn chạy qua core UI surfaces mà không cần bật mod nào.
- [x] Có test cho engine effect, research effect và training/vacation/idle không bị ảnh hưởng.
- [x] Có smoke test UI core để xác nhận dialog/container Workstation không cần mod nào.

## Blocked by

- Issue 08: Project Hardware Requirement và soft penalty trong phát triển game

## Implementation notes

Issue 09 hoàn tất effect Workstation cho tạo engine và research, đồng thời polish UI core để tự đứng vững mà không cần mod nào. Engine creation lấy speed/output modifier theo Workstation của từng nhân vật và áp thêm output factor khi tính efficiency từng engine part. Research thường lấy progress/output modifier theo Workstation của nhân vật, cộng thêm XP output nhỏ khi item có `showXPGain`, nhưng training, vacation và idle không nhận bonus hoặc penalty. UI Workstation được namespace rõ trong core CSS, bổ sung icon action tĩnh và có smoke test chống phụ thuộc mod/Lucide/runtime `node_modules`.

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
- `game/css/layout.css` - namespace style Workstation dialog/button/icon để UI core tự đứng vững và không phụ thuộc selector từ mod.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau thay đổi runtime.
- `.scratch/workstation-system/issues/09-engine-research-effects-and-core-ui-polish.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 09.

Files deleted:

- Không có.
