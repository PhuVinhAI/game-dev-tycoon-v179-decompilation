# Hướng Dẫn Kiểm Tra Nhanh

Hướng dẫn này dùng để smoke test runtime thật cho core hiện tại. Smoke test không thay thế test tự động.

## Không Cần Mod

Chạy trực tiếp bằng NW.js SDK trong repo:

```powershell
npm run dev:game
```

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

Sau khi sửa `src/boot/game-flags.js`: chạy lại `npm run dev:game`.

## Mod `techtycoon-quickTest` Tùy Chọn

Source mod: `tech-industry-tycoon-core/dev-mods/techtycoon-quickTest/`

Deploy: tự copy → `game/mods/techtycoon-quickTest/` mỗi lần `npm run build`.

1. Main menu → **Mods**
2. Bật **Tech Industry Tycoon Mod API** (`techtycoon-modAPI`)
3. Bật **Quick Test (Dev)**
4. **Restart game** một lần

Mod sẽ:

- Tiền bắt đầu **500K**
- Tự **Fast speed** khi new game / load save

## New Game Nhanh Nhất

1. `npm run dev:game`
2. New → đặt tên → Continue
3. Nhấn `5` (extra-fast) hoặc `4` (super-fast)
4. Nhấn `S` để save nhanh, `L` để test load

## APK

1. `npm run apk:debug`
2. Cài `android/app/build/outputs/apk/debug/app-debug.apk`
3. Mở app, chạm splash, tạo new game và test save/load

## Tắt Debug Trước Khi Chơi Thật

Trong `src/boot/game-flags.js` đổi lại `ghg6: !1` và disable mod Quick Test.
