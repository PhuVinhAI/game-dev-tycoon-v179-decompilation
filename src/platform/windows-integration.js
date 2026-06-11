/**
 * platform/windows-integration.js — Tích hợp Windows 8 / WinRT (chỉ chạy khi PlatformShim.ISWIN8).
 * Định nghĩa global: WindowsIntegration.
 * Chức năng: badge pause/resume trên tile, live tile (text + ảnh vẽ bằng canvas),
 * tên người dùng Windows, mở trang review Store, đổi receipt Windows Store lấy Steam key.
 * Trên NW.js desktop, ISWIN8 = undefined nên toàn bộ thân IIFE này không chạy.
 */
var WindowsIntegration = {};
(function() {
  if (PlatformShim.ISWIN8) {
    var integration = WindowsIntegration,
      badgeUpdater = Windows.UI.Notifications.BadgeUpdateManager.createBadgeUpdaterForApplication(),
      userName = "Player".localize();
    // Lấy tên hiển thị thật của user (bất đồng bộ; trước khi xong dùng tạm "Player")
    Windows.System.UserProfile.UserInformation.getDisplayNameAsync().then(function(displayName) { userName = displayName });
    integration.goToReviewPage = function() { var storeUri = new Windows.Foundation.Uri("ms-windows-store:REVIEW?PFN={0}".format(Windows.ApplicationModel.Package.current.id.familyName));
      Windows.System.Launcher.launchUriAsync(storeUri).done() };
    integration.getUserName = function() { return userName };
    $(document).ready(function() {
      $(document).find("#resumeCommandButton").hide();
      $(document).find("#gamePausedOverlay").hide()
    });
    // Khi pause: hiện badge "paused" trên tile + overlay tạm dừng trong game
    integration.onPause = function() { badgeUpdater.clear(); var badgeXml = new Windows.Data.Xml.Dom.XmlDocument;
      badgeXml.loadXml('<badge version="1" value="paused"/>');
      badgeUpdater.update(new Windows.UI.Notifications.BadgeNotification(badgeXml));
      $(document).find("#pauseCommandButton").hide();
      $(document).find("#gamePausedOverlay").css({ opacity: 0 }).show().transit({ opacity: 1 });
      $(document).find("#resumeCommandButton").show() };
    // Khi resume: xoá badge + ẩn overlay
    integration.onResume = function() {
      var badgeXml = new Windows.Data.Xml.Dom.XmlDocument;
      badgeXml.loadXml('<badge version="1" value="none"/>');
      badgeUpdater.update(new Windows.UI.Notifications.BadgeNotification(badgeXml));
      $(document).find("#pauseCommandButton").show();
      $(document).find("#gamePausedOverlay").transit({ opacity: 0 });
      $(document).find("#resumeCommandButton").hide()
    };
    var touchCapabilities = new Windows.Devices.Input.TouchCapabilities;
    integration.isTouchCapable = touchCapabilities.touchPresent;
    var tileUpdater = Windows.UI.Notifications.TileUpdateManager.createTileUpdaterForApplication();
    // Cập nhật live tile dạng TEXT: tên công ty, cash, fans, bestseller.
    integration.updateTile = function() {
      var tileXml = Windows.UI.Notifications.TileUpdateManager.getTemplateContent(Windows.UI.Notifications.TileTemplateType.tileWideText01);
      if (!GameManager.company || 0 >= GameManager.company.gameLog.length) tileUpdater.clear();
      else { var company = GameManager.company,
          bestSeller = company.getBestSeller();
        // Bug gốc (giữ nguyên): bestSeller bị gán thành CHUỖI title, nhưng dòng dưới
        // lại đọc .title lần nữa => dòng tile luôn là "Bestseller: undefined"
        bestSeller && (bestSeller = bestSeller.title); for (var textNodes = tileXml.getElementsByTagName("text"), lines = [company.name, UI.getShortNumberString(company.cash) + " cash", UI.getShortNumberString(company.fans) + " fans", "Bestseller: " + bestSeller.title], i = 0; i < textNodes.length; i++) textNodes[i].appendChild(tileXml.createTextNode(lines[i]));
        tileXml = new Windows.UI.Notifications.TileNotification(tileXml); // tái sử dụng biến: XML -> notification
        tileUpdater.update(tileXml) }
    };
    // Giảm dần cỡ chữ đến khi text vừa maxWidth (đo bằng createjs.Text), không nhỏ hơn minSize (mặc định 10).
    // Lưu ý: luôn giảm thêm 1 sau lần đo cuối (quirk gốc do c-- nằm trong vòng do/while).
    var fitFontSize = function(text, fontTemplate, fontSize, maxWidth, minSize) {
        minSize || (minSize = 10);
        do {
          // Quirk gốc: `measured` khai báo var 2 lần (chuỗi font -> đối tượng Text)
          var measured = fontTemplate.format(fontSize),
            measured = new createjs.Text(text, measured, "black");
          fontSize--
        } while (measured.getMeasuredWidth() > maxWidth && fontSize > minSize);
        return fontSize
      },
      cachedTileImage, imageTileBusy, renderTileImage = function(onSaved) {
        // Vẽ tile 558x270: nền active-tile.png + tên công ty, bestseller, fans, cash, achievements
        var company = GameManager.company;
        if (company && 0 !== company.gameLog.length) {
          var canvas = document.createElement("canvas");
          canvas.width = 558;
          canvas.height = 270;
          cachedTileImage || (cachedTileImage = $('<img src="/images/active-tile.png" />'));
          var drawAndSave = function() {
            var ctx = canvas.getContext("2d");
            ctx.drawImage(cachedTileImage[0], 0, 0);
            ctx.textAlign = "center";
            var fontTemplate = UI.IS_SEGOE_UI_INSTALLED ? "bold {0}pt Segoe UI" : "bold {0}pt Open Sans",
              fittedSize = fitFontSize(company.name, fontTemplate, 40, 300);
            ctx.fillStyle = "black";
            ctx.font = fontTemplate.format(fittedSize);
            ctx.fillText(company.name, 370, 50);
            // lineText được tái sử dụng cho từng dòng: bestseller -> fans -> cash -> achievements
            var lineText = company.gameLog.slice().sort(function(gameA,
                gameB) { return gameB.unitsSold - gameA.unitsSold }).first().title,
              fittedSize = fitFontSize(lineText, fontTemplate, 22, 250);
            ctx.font = fontTemplate.format(fittedSize);
            ctx.fillText(lineText, 370, 90);
            lineText = UI.getShortNumberString(company.fans) + " fans";
            fittedSize = fitFontSize(lineText, fontTemplate, 40, 290);
            ctx.font = fontTemplate.format(fittedSize);
            ctx.fillText(lineText, 370, 160);
            lineText = UI.getShortNumberString(company.cash) + " cash";
            fittedSize = fitFontSize(lineText, fontTemplate, 32, 250);
            ctx.font = fontTemplate.format(fittedSize);
            ctx.fillText(lineText, 370, 210);
            lineText = "{0} Achievements unlocked!".format(Achievements.getAllItems().count(function(item) { return Achievements.hasAchieved(item) }));
            fittedSize = fitFontSize(lineText, fontTemplate, 17, 250);
            ctx.font = fontTemplate.format(fittedSize);
            ctx.fillText(lineText, 370, 250);
            DataStore.saveCanvasToFile(canvas,
              "active-tile.png", onSaved)
          };
          cachedTileImage.complete ? drawAndSave() : cachedTileImage.load(function() { cachedTileImage.complete = !0;
            drawAndSave() })
        }
      };
    // Cập nhật live tile dạng ẢNH: vẽ canvas -> lưu file -> đẩy 2 notification (logo + ảnh active).
    // imageTileBusy chống chạy chồng lần cập nhật.
    integration.updateImageTile = function() {
      if (!imageTileBusy) {
        imageTileBusy = !0;
        try {
          renderTileImage(function() {
            try {
              var tileXml = Windows.UI.Notifications.TileUpdateManager.getTemplateContent(Windows.UI.Notifications.TileTemplateType.tileWideImage),
                imageNodes = tileXml.getElementsByTagName("image");
              imageNodes[0].setAttribute("src", "ms-appdata:///images/logo-wide.png");
              var notification = new Windows.UI.Notifications.TileNotification(tileXml);
              imageTileUpdater.update(notification);
              imageNodes[0].setAttribute("src", "ms-appdata:///local/active-tile.png");
              notification = new Windows.UI.Notifications.TileNotification(tileXml);
              imageTileUpdater.update(notification)
            } catch (err) { Logger.LogInfo("game tile update failed", err) } imageTileBusy = !1
          })
        } catch (err) { Logger.LogInfo("game tile update failed", err) }
      }
    };
    var imageTileUpdater = Windows.UI.Notifications.TileUpdateManager.createTileUpdaterForApplication();
    // Bật lại nút "Get Steam Key" (gọi sau khi request xong hoặc lỗi)
    integration.showGetSteamKey = function() { var buttonElement = document.getElementById("steamkey");
      buttonElement.lastElementChild.innerText = "Get Steam Key".localize();
      buttonElement.disabled = !1 };
    // Gửi receipt Windows Store lên server Greenheart để đổi Steam key.
    // Server trả về URI steam:// (mở launcher) hoặc "INVALID"/text lỗi.
    integration.getSteamkey = function() {
      Windows.ApplicationModel.Store.CurrentApp.getAppReceiptAsync().done(function(receipt) {
        receipt = encodeURIComponent(receipt);
        PlatformShim.xhr({
          type: "POST",
          url: "http://customers.greenheartgames.com/winstore",
          headers: { "Content-type": "application/x-www-form-urlencoded" },
          data: "data=" + receipt
        }, function(response) {
          if (response && response.responseText)
            if ("INVALID" == response.responseText) WindowsIntegration.showGetSteamKey(), Logger.LogError("Could not verify app receipt", null, "Could not verify app receipt from Windows Store.".localize());
            else try {
              // Response không phải URI hợp lệ -> hiện nguyên văn cho người dùng
              try { var steamKeyUri = new Windows.Foundation.Uri(response.responseText) } catch (uriErr) { WindowsIntegration.showGetSteamKey();
                PlatformShim.alert(response.responseText, "Response"); return } Windows.System.Launcher.launchUriAsync(steamKeyUri).done();
              WindowsIntegration.showGetSteamKey()
            } catch (err) { WindowsIntegration.showGetSteamKey(), Logger.LogError("Invalid response: " + response.responseText, err, "Could not verify app receipt from Windows Store.".localize()) } else WindowsIntegration.showGetSteamKey(), Logger.LogError("No response from server.", null, "No response from server. Please try again later.".localize())
        }, function(xhrError) {
          WindowsIntegration.showGetSteamKey();
          Logger.LogError("Could not verify app receipt", null, "Could not verify app receipt from Windows Store.".localize() +
            "\n" + xhrError.statusText)
        })
      }, function(receiptError) { WindowsIntegration.showGetSteamKey();
        Logger.LogError("Could not get app receipt", null, "Could not get app receipt from Windows Store.".localize() + "\n" + receiptError.statusText) })
    }
  }
})();
