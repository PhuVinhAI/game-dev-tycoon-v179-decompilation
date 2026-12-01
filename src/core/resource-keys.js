/**
 * ResourceKeys — bảng đường dẫn ảnh: office các level (1-4) + bộ ảnh preview
 * nhân vật (đầu/thân/tay/quần...) cho màn hình tạo nhân vật.
 * Mọi key được $.extend thẳng lên ResourceKeys (vd ResourceKeys.Level2Desk).
 * getLevelResources(level...) trả về mảng URL ảnh của các level yêu cầu
 * (dùng để preload trước khi chuyển office).
 */

import { PlatformShim } from "./platform-shim.js";
import { publishRuntime } from "../runtime/compatibility.js";

let ResourceKeys = {};
(function () {
  let objectValues, level2Images, level3Images, level4Images;

  let keys = ResourceKeys,
    level1Images = {},
    basePath = "./images/";
  PlatformShim.ISLOWRES && (basePath = "./images1366/");
  level1Images.Level1 = basePath + "level1.png";
  level1Images.PreviewChair = "./images/player/chair.png";
  level1Images.PreviewPants1 = "./images/player/pants.png";
  level1Images.PreviewPants9 = "./images/player/pants9.png";
  level1Images.PreviewHands1 = "./images/player/hands1.png";
  level1Images.PreviewHands4 = "./images/player/hands4.png";
  level1Images.PreviewHands5 = "./images/player/hands5.png";
  level1Images.PreviewHands9 = "./images/player/hands9.png";
  level1Images.PreviewHands10 = "./images/player/hands10.png";
  level1Images.PreviewHands12 = "./images/player/hands12.png";
  level1Images.PreviewBody1 = "./images/player/body1.png";
  level1Images.PreviewBody2 = "./images/player/body2.png";
  level1Images.PreviewBody3 = "./images/player/body3.png";
  level1Images.PreviewBody4 = "./images/player/body4.png";
  level1Images.PreviewBody5 = "./images/player/body5.png";
  level1Images.PreviewBody6 = "./images/player/body6.png";
  level1Images.PreviewBody7 = "./images/player/body7.png";
  level1Images.PreviewBody8 = "./images/player/body8.png";
  level1Images.PreviewBody9 = "./images/player/body9.png";
  level1Images.PreviewBody10 = "./images/player/body10.png";
  level1Images.PreviewBody11 = "./images/player/body11.png";
  level1Images.PreviewBody12 = "./images/player/body12.png";
  level1Images.PreviewHead1 = "./images/player/head1.png";
  level1Images.PreviewHead2 = "./images/player/head2.png";
  level1Images.PreviewHead3 = "./images/player/head3.png";
  level1Images.PreviewHead4 = "./images/player/head4.png";
  level1Images.PreviewHead5 = "./images/player/head5.png";
  level1Images.PreviewHead6 = "./images/player/head6.png";
  level1Images.PreviewHead7 = "./images/player/head7.png";
  level1Images.PreviewHead8 = "./images/player/head8.png";
  level1Images.PreviewHead9 = "./images/player/head9.png";
  level1Images.PreviewHead10 = "./images/player/head10.png";
  level1Images.PreviewHead11 = "./images/player/head11.png";
  level1Images.PreviewHead12 = "./images/player/head12.png";
  level1Images.PreviewDesk = "./images/player/desk.png";
  $.extend(keys, level1Images);
  // Trả mảng URL ảnh của các level truyền vào (1-4); quirk gốc: `throw new "..."`
  keys.getLevelResources = function () {
    let levelMaps, results, i;
    for (
      levelMaps = [level1Images, level2Images, level3Images, level4Images], results = [], i = 0;
      i < arguments.length;
      i++
    ) {
      let level = arguments[i];
      if (levelMaps.length < level) throw new "invalid level: "() + level;
      results.addRange(objectValues(levelMaps[level - 1]));
    }
    return results;
  };
  // Gom mọi giá trị (URL) trong một map thành mảng
  ((objectValues = function (map) {
    let values = [],
      key;
    for (key in map) map.hasOwnProperty(key) && values.push(map[key]);
    return values;
  }),
    (level2Images = {}),
    (level3Images = {}),
    (level4Images = {}));
  level2Images.Level2 = basePath + "superb/level2.png";
  level2Images.Level2Desk = basePath + "superb/level2Desk.png";
  level2Images.Level2C1 = basePath + "superb/level2C1.png";
  level2Images.Level2C2 = basePath + "superb/level2C2.png";
  level2Images.Level2C2Keyboard = basePath + "superb/level2C2Keyboard.png";
  level2Images.Level2C3 = basePath + "superb/level2C3.png";
  level2Images.Level2C4 = basePath + "superb/level2C4.png";
  $.extend(keys, level2Images);
  level3Images.Level3 = basePath + "superb/level3.png";
  level3Images.Level3Desk = basePath + "superb/level3Desk.png";
  level3Images.Level3C1 = basePath + "superb/level3C1.png";
  level3Images.Level3C2 = basePath + "superb/level3C2.png";
  level3Images.Level3C2Keyboard = basePath + "superb/level3C2Keyboard.png";
  level3Images.Level3C3 = basePath + "superb/level3C3.png";
  level3Images.Level3C4 = basePath + "superb/level3C4.png";
  $.extend(keys, level3Images);
  level4Images.Level4 = basePath + "superb/level4.png";
  level4Images.Level4LockedLeft = basePath + "superb/level4LockedLeft.png";
  level4Images.Level4LockedRight = basePath + "superb/level4LockedRight.png";
  level4Images.Level4Desk = basePath + "superb/level4Desk.png";
  level4Images.Level4C1 = basePath + "superb/level4C1.png";
  level4Images.Level4C2 = basePath + "superb/level4C2.png";
  level4Images.Level4C2Keyboard = basePath + "superb/level4C2Keyboard.png";
  level4Images.hwDesk1 = basePath + "superb/hwDesk1.png";
  level4Images.hwDesk2 = basePath + "superb/hwDesk2.png";
  level4Images.rndDesk1 = basePath + "superb/rndDesk1.png";
  level4Images.rndDesk2 = basePath + "superb/rndDesk2.png";
  $.extend(keys, level4Images);
})();

publishRuntime({
  get ResourceKeys() {
    return ResourceKeys;
  },
  set ResourceKeys(value) {
    ResourceKeys = value;
  },
});

export { ResourceKeys };
