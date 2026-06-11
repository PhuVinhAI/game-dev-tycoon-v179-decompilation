/**
 * UI.showSupportUsOptionsWindow — dialog "ủng hộ chúng tôi" (chủ yếu Win8):
 * nút đánh giá trên Store, gửi feedback qua mail, và 2 gói supporter pack
 * (mua in-app qua SupportPacks; chỉ hiện khi remoteSettings cho phép).
 */
(function() {
  UI.showSupportUsOptionsWindow = function(notification, onClosed) {
    var dialog = $("#supporterDialog");
    dialog.find(".rateAndReview").clickExcl(function() { Sound.click();
      ghg4.ghg5("supporter:rate/review clicked");
      PlatformShim.goToReviewPage() });
    dialog.find(".sendFeedback").clickExcl(function() { Sound.click();
      ghg4.ghg5("supporter:send feedback clicked");
      Windows.System.Launcher.launchUriAsync(new Windows.Foundation.Uri("mailto:support@greenheartgames.com?Subject=Game%20Dev%20Tycoon")).done() });
    dialog.find(".okButton").clickExclOnce(function() {
      Sound.click();
      dialog.dialog("close")
    });
    dialog.find(".packOptions").hide();
    // Nạp 2 gói supporter từ Store; đủ 2 gói (hoặc đang debug) mới hiện khu packOptions
    DataStore.remoteSettings.supporterPacksEnabled && SupportPacks.getPacks(function(listing) {
      listing = listing.productListings;
      var packCount = 0;
      if (listing.hasOwnProperty("1")) {
        var pack = listing["1"];
        (function(pack) { var button = dialog.find(".pack1");
          button.text(pack.name + " ({0})".format(pack.formattedPrice)).clickExcl(function() { Sound.click();
            ghg4.ghg5("supporter:pack 1 clicked");
            SupportPacks.buy(pack.name, function() { button.text(pack.name + " ({0}) - purchased!".localize().format(pack.formattedPrice)).effect("pulsate", { times: 2 }) }) }) })(pack);
        packCount++
      }
      listing.hasOwnProperty("2") && (pack = listing["2"], function(pack) { var button = dialog.find(".pack2");
        button.text(pack.name + " ({0})".format(pack.formattedPrice));
        button.clickExcl(function() { Sound.click();
          ghg4.ghg5("supporter:pack 2 clicked");
          SupportPacks.buy(pack.name, function() { button.text(pack.name + " ({0}) - purchased!".localize().format(pack.formattedPrice)).effect("pulsate", { times: 2 }) }) }) }(pack), packCount++);
      (2 == packCount || GameFlags.ghg6) && dialog.find(".packOptions").fadeIn()
    });
    dialog.gdDialog({
      popout: !0,
      close: !0,
      onClose: function() {
        notification && GameManager.removeFromActiveNotifications(notification);
        GameManager.resume(!0);
        onClosed && onClosed()
      }
    })
  }
})();
