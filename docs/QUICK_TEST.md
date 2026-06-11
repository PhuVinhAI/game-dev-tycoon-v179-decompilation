# Quick testing guide

## Không cần mod — smoke test cơ bản

Chỉ cần mở `GameDevTycoon.exe` sau `npm run build`:

1. Main menu → New
2. Chơi vài tuần
3. Save / Load

## Debug keyboard (đã bật trong fork)

File `src/core/01-game-flags.js` có `ghg6: !0` — phím tắt khi **không** mở dialog:

| Phím | Tác dụng |
|------|----------|
| `` ` `` | Pause / unpause |
| `1` | Slow (0.5×) |
| `2` | Normal |
| `3` | Fast (2.5×) |
| `4` | Super-fast (10×) — cần ghg6 |
| `5` | Extra-fast (100×) — cần ghg6 |
| `S` | Quick save (auto slot) |
| `L` | Quick reload (auto slot) |
| `R` | Test save + reload |
| `←` `→` | Scroll office zones |

Sau khi sửa `01-game-flags.js`: `npm run build` rồi restart game.

## Mod `gdt-quickTest` (tùy chọn)

Source: `gdt-core/dev-mods/gdt-quickTest/`  
Deploy: tự copy → `mods/gdt-quickTest/` mỗi lần `npm run build`

1. Main menu → **Mods**
2. Bật **Game Dev Tycoon Mod API** (gdt-modAPI)
3. Bật **Quick Test (Dev)**
4. **Restart game** (bắt buộc)

Mod sẽ:

- Tiền bắt đầu **500K**
- Tự **Fast speed** khi new game / load save

## New game nhanh nhất

1. `npm run build`
2. Mở game
3. New → đặt tên → Continue
4. Nhấn `5` (extra-fast) hoặc `4` (super-fast)
5. Nhấn `S` để save nhanh, `L` để test load

## Tắt debug trước khi chơi thật

Trong `01-game-flags.js` đổi lại `ghg6: !1` và disable mod Quick Test.
