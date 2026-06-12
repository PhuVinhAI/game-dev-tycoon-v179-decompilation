/**
 * UpdateNotifications — dialog vòng đời ứng dụng:
 * - showFullGameIsAvailable: mời mua bản đầy đủ (bản trial/lite), mở Store.
 * - checkAndShowNotifications: thông báo "app đã cập nhật" một lần duy nhất
 *   (cờ "shown-udate-notification-v1" trong DataStore — typo "udate" là key gốc).
 * Quirk gốc: `if (!Steam)` luôn false vì Steam là object — nhánh này thực tế
 * không bao giờ chạy trong build hiện tại. Giữ nguyên hành vi.
 */
var UpdateNotifications = {};
(function() {
  var notifications = UpdateNotifications;
  // Dialog "bản đầy đủ đã có" — nút OK mở trang Store (Win8 dùng launcher hệ thống)
  notifications.showFullGameIsAvailable = function() {
    var dialog = $("#fullGameAvailable");
    dialog.find(".okButton").clickExcl(function() {
      var fullGameUri = DataStore.getValue("full-game-uri");
      if (PlatformShim.ISWIN8) {
        var windowsUri = new Windows.Foundation.Uri(fullGameUri);
        Windows.System.Launcher.launchUriAsync(windowsUri).then(function(launched) {
          launched ? ghg4.ghg5("navigate-to-full-game", { url: fullGameUri, success: !0 }) : (ghg4.ghg5("navigate-to-full-game", { url: fullGameUri, success: !1 }), Windows.UI.Popups.MessageDialog("It seems that something went wrong when trying to go to the Store page for the full app.\nPlease try again and if the issue persists please contact support@greenheartgames.com or search for Game Dev Tycoon manually on the Windows Store.".localize(),
            "Store Error".localize()).showAsync())
        })
      } else PlatformShim.openUrlExternal(fullGameUri)
    });
    ghg4.ghg5("showing full game available message");
    dialog.gdDialog({ zIndex: 7500, popout: !0, close: !0 })
  };
  // Hiện thông báo cập nhật 1 lần cho người chơi cũ (có save sẵn)
  notifications.checkAndShowNotifications = function() {
    if (!Steam) {
      var saveGames = GameManager.getSaveGames();
      if (!saveGames || !saveGames.length) DataStore.setValue("shown-udate-notification-v1", !0);
      else if (!DataStore.getValue("shown-udate-notification-v1")) {
        var updateDialog = $("#appUpdateNotificationV1");
        updateDialog.find(".okButton").clickExclOnce(function() {
          DataStore.setValue("shown-udate-notification-v1",
            !0);
          updateDialog.dialog("close")
        });
        updateDialog.gdDialog({ zIndex: 7500 })
      }
    }
  }
})();
