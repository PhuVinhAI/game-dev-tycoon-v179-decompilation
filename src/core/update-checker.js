/**
 * UpdateChecker — kiểm tra bản cập nhật cho bản non-Steam (NW.js).
 * Gọi HTTP về greenheartgames.com, so sánh version "major.minor.patch",
 * nếu có bản mới thì hiện dialog với nút tải về. Tự chạy ngay khi load file.
 * LƯU Ý quirk gốc: VERSION = "1.7.9" nhưng chuỗi đem so sánh là "1.7.8" — giữ nguyên.
 */
var UpdateChecker = {};
(function() {
  // Parse "1.7.9" → { major, minor, patch }; trả null nếu không hợp lệ
  function parseVersion(versionString) { if ("string" != typeof versionString) return null; var segments = versionString.split(".");
    var major = parseInt(segments[0]); var minor = parseInt(segments[1]),
      patch = parseInt(segments[2]); return isNaN(major) || isNaN(minor) || isNaN(patch) ? null : { major: major, minor: minor, patch: patch } }
  var checker = UpdateChecker;
  checker.VERSION = "1.7.9";
  checker.checkForUpdate = function() {
    if (!GameFlags.IS_STEAM && PlatformShim.hasNode && PlatformShim.hasNode()) {
      try { var currentVersion = parseVersion("1.7.8") } catch (e) { currentVersion = null }
      if (currentVersion) {
        try { require("nw.gui").App.clearCache() } catch (e) {}
        var platformKey = navigator.platform;
        if (platformKey = platformKey.startsWith("Win") ? "win" : platformKey.startsWith("Mac") ? "mac" : platformKey.startsWith("linux") ? "linux" : null) {
          // Bản lite (trial, ghg7) và bản đầy đủ có kênh release khác nhau
          var releaseUrl =
            "http://www.greenheartgames.com/utils/releases/gdt/lite/" + platformKey;
          GameFlags.ghg7 || (releaseUrl = "http://www.greenheartgames.com/utils/releases/gdt/" + platformKey);
          // Server trả về "x.y.z;url-tải-về" — có bản mới hơn thì hiện dialog
          $.get(releaseUrl, function(response) { if (-1 != response.indexOf(";")) { response = response.split(";"); try { var remoteVersion = parseVersion(response[0]) } catch (e) { remoteVersion = null } remoteVersion && remoteVersion && currentVersion && (remoteVersion.major > currentVersion.major || remoteVersion.major == currentVersion.major && (remoteVersion.minor > currentVersion.minor || remoteVersion.minor == currentVersion.minor && remoteVersion.patch > currentVersion.patch)) && showUpdateDialog(response[1]) } })
        } else ghg4.ghg5("check-update-error", { msg: "unknown platform" })
      } else PlatformShim.alert("version not valid: 1.7.8")
    }
  };
  // Dialog "có bản cập nhật" với nút mở link tải về
  var showUpdateDialog = function(downloadUrl) {
    var dialog = $("#upateNotificationWindow");
    dialog.find(".updateButton").clickExclOnce(function() { Sound.click();
      PlatformShim.openUrlExternal(downloadUrl);
      dialog.dialog("close") });
    dialog.gdDialog({ zIndex: 15E3, popout: !0, close: !0 })
  };
  checker.checkForUpdate()
})();
