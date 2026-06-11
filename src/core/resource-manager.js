/**
 * GameDev.ResourceManager — cache tài nguyên (ảnh/âm thanh) qua html5Preloader.
 * ensureResources: nạp trước danh sách URL rồi mới gọi callback.
 * LƯU Ý: `rm`, `i`, `length` là implicit global từ bản gốc (không có var) —
 * giữ nguyên để không đổi hành vi.
 */
var GameDev = { ResourceManager: {} };
(function() {
  rm = GameDev.ResourceManager;
  rm.resources = {};
  // Đảm bảo mọi URL trong danh sách đã được nạp vào cache rồi mới gọi callback
  rm.ensureResources = function(urls, callback) { if (0 == urls.length) callback();
    else { var preloader = new html5Preloader,
        hasNewFiles = !1;
      i = 0; for (length = urls.length; i < length; i++) { var url = urls[i];
        url && !rm.resources[url] && (preloader.addFiles(url), hasNewFiles = !0) } hasNewFiles ? (preloader.onerror = function(errorMessage) { alert(errorMessage) }, preloader.onfinish = function() { i = 0; for (length = urls.length; i < length; i++) { var url = urls[i];
          rm.resources[url] || (rm.resources[url] = preloader.getFile(url)) } callback() }) : callback() } };
  // Gỡ các tài nguyên khỏi cache (đặt undefined, không xóa key)
  rm.removeResources = function(urls) {
    for (var index = 0; index < urls.length; index++) {
      var url = urls[index];
      rm.resources.hasOwnProperty(url) &&
        (rm.resources[url] = void 0)
    }
  }
})();
