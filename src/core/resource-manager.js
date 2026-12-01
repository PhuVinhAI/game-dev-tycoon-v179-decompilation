/**
 * GameDev.ResourceManager — cache tài nguyên (ảnh/âm thanh) qua html5Preloader.
 * ensureResources: nạp trước danh sách URL rồi mới gọi callback.
 */

import { publishRuntime } from "../runtime/compatibility.js";

let GameDev = { ResourceManager: {} };
(function () {
  const rm = GameDev.ResourceManager;
  rm.resources = {};
  // Đảm bảo mọi URL trong danh sách đã được nạp vào cache rồi mới gọi callback
  rm.ensureResources = function (urls, callback) {
    if (0 == urls.length) callback();
    else {
      let preloader = new html5Preloader(),
        hasNewFiles = false;
      for (const url of urls) {
        url && !rm.resources[url] && (preloader.addFiles(url), (hasNewFiles = true));
      }
      hasNewFiles
        ? ((preloader.onerror = function (errorMessage) {
            alert(errorMessage);
          }),
          (preloader.onfinish = function () {
            for (const url of urls) {
              rm.resources[url] || (rm.resources[url] = preloader.getFile(url));
            }
            callback();
          }))
        : callback();
    }
  };
  // Gỡ các tài nguyên khỏi cache (đặt undefined, không xóa key)
  rm.removeResources = function (urls) {
    for (let index = 0; index < urls.length; index++) {
      let url = urls[index];
      rm.resources.hasOwnProperty(url) && (rm.resources[url] = undefined);
    }
  };
})();

publishRuntime({
  get GameDev() {
    return GameDev;
  },
  set GameDev(value) {
    GameDev = value;
  },
});

export { GameDev };
