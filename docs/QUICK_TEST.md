# Quick Testing Guide

Hướng dẫn này dùng để smoke test runtime thật cho core hiện tại. Smoke test không thay thế test tự động.

## Không Cần Mod

Chạy `npm run build`, rồi `npm run export:game`, sau đó mở `GameDevTycoon.exe`:

1. Main menu → New
2. Chơi vài tuần
3. Save / Load

## Debug Keyboard

File `src/boot/game-flags.js` có `ghg6: !0` — phím tắt khi **không** mở dialog:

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

Sau khi sửa `src/boot/game-flags.js`: `npm run build`, `npm run export:game`, rồi restart game.

## Mod `gdt-quickTest` Tùy Chọn

Source: `gdt-core/dev-mods/gdt-quickTest/`

Deploy: tự copy → `game/mods/gdt-quickTest/` mỗi lần `npm run build`; `npm run export:game` sẽ đưa mod sang thư mục game chính.

1. Main menu → **Mods**
2. Bật **Game Dev Tycoon Mod API** (`gdt-modAPI`)
3. Bật **Quick Test (Dev)**
4. **Restart game** một lần

Mod sẽ:

- Tiền bắt đầu **500K**
- Tự **Fast speed** khi new game / load save

## New Game Nhanh Nhất

1. `npm run build`
2. `npm run export:game`
3. Mở game
4. New → đặt tên → Continue
5. Nhấn `5` (extra-fast) hoặc `4` (super-fast)
6. Nhấn `S` để save nhanh, `L` để test load

## APK

1. `npm run apk:debug`
2. Cài `android/app/build/outputs/apk/debug/app-debug.apk`
3. Mở app, chạm splash, tạo new game và test save/load

## Tắt Debug Trước Khi Chơi Thật

Trong `src/boot/game-flags.js` đổi lại `ghg6: !1` và disable mod Quick Test.
