# Kiến Trúc

Tài liệu này mô tả Game Dev Tycoon v1.7.9 như một runtime target cho mod thường.

## Stack

| Khu vực | Runtime |
| --- | --- |
| Shell | NW.js |
| Entry | `defaultBrowser.html` |
| Core bundle | `compressed/codeNw.js` |
| Mod bridge | `js/GDT.js`, `js/modSupport.js` |
| UI | jQuery 1.7, jQuery UI 1.8, dialog custom |
| Render | EaselJS/CreateJS canvas stage |
| Audio/assets | SoundJS, PreloadJS, `ResourceManager` |
| Persistence | `DataStore`, save slot, localStorage, Steam Cloud tùy bản |

## Thứ Tự Load

```text
libraries
  -> i18n/languages.js
  -> compressed/codeNw.js
  -> js/GDT.js
  -> js/modSupport.js
  -> mod đã bật
```

Mod thường load sau core. Startup đã chạy xong thì không sửa ngược trực tiếp
được, nhưng global, prototype, UI object, DOM node, canvas stage, save object,
và flow runtime còn sống vẫn có thể patch cho phần chơi sau đó.

## Runtime Surface Chính

| Surface | Vai trò |
| --- | --- |
| `GameManager` | state machine, save/load, tick/draw loop |
| `Company` | model save công ty, staff, game, tiền, flags |
| `Game` | model game đang làm/đã phát hành |
| `Character` | mô phỏng làm việc của player/staff |
| `General` | mô phỏng tuần và công thức D/T/R |
| `Reviews` | pipeline chấm review |
| `Sales` | mô phỏng sales và maintenance |
| `UI` | dialog, context menu, panel |
| `VisualsManager` | scene văn phòng, nhân vật, máy tính, button |
| `CanvasManager` | canvas stage và layout màn hình |
| `Research` | catalog research và engine parts |
| `Topics`, `Platforms` | catalog content |
| `DataStore` | abstraction lưu dữ liệu |

## Flow Runtime

Flow cao cấp:

```text
GameManager.start()
  -> update/draw loop
  -> tick work/research/engine/contract của nhân vật
  -> spawn điểm và refresh visual
  -> update tiến độ feature
  -> mô phỏng tuần
```

Flow phát triển game:

```text
Idle
  -> CreateGame
  -> GameDefinition
  -> PickWorkItems
  -> ExecuteWorkItems
  -> ReleaseGame
  -> Idle
```

Patch owner đang giữ hành vi cần đổi. Nếu owner giấu local trong closure, patch
hàm export lớn hơn hoặc dựng lại state mà hàm đó tạo ra.

## Save Data

Vị trí an toàn nhất cho dữ liệu theo save của mod:

```text
GameManager.company.flags.<modKey>
```

Dữ liệu global/settings của mod thì dùng `GDT.getDataStore("mod-id")` khi có
`gdt-modAPI`.

Không đổi tên property save gốc như `dF`, `tF`, `flags`, `currentGame`,
`staff`, `featureLog`, hoặc `mods`. Đây là format save.

## Bản Copy Tham Chiếu

`game-reference/` là snapshot nhỏ copy từ thư mục game cha:

| Thư mục | Dùng để |
| --- | --- |
| `root/defaultBrowser.html` | xem thứ tự script load |
| `js/` | đọc `GDT.js` và `modSupport.js` |
| `mods/gdt-modAPI/` | tra Mod API chính thức |
| `css/` | xem class/style UI vanilla |
| `libs/` | xem thư viện có sẵn lúc runtime |
| `licenses/` | license của thư viện bundle |

Refresh bằng `npm run reference:sync`.

## Build Manifest

`build/parts.json` định nghĩa thứ tự nối source cho
`npm run build -- --no-deploy`. Folder chỉ để người đọc dễ tra; thứ tự runtime
lấy từ manifest này.
