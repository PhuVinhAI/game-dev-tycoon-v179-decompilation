(function() {
  UI.showSupportUsOptionsWindow = function(a, b) {
    var c = $("#supporterDialog");
    c.find(".rateAndReview").clickExcl(function() { Sound.click();
      ghg4.ghg5("supporter:rate/review clicked");
      PlatformShim.goToReviewPage() });
    c.find(".sendFeedback").clickExcl(function() { Sound.click();
      ghg4.ghg5("supporter:send feedback clicked");
      Windows.System.Launcher.launchUriAsync(new Windows.Foundation.Uri("mailto:support@greenheartgames.com?Subject=Game%20Dev%20Tycoon")).done() });
    c.find(".okButton").clickExclOnce(function() {
      Sound.click();
      c.dialog("close")
    });
    c.find(".packOptions").hide();
    DataStore.remoteSettings.supporterPacksEnabled && SupportPacks.getPacks(function(a) {
      a = a.productListings;
      var b = 0;
      if (a.hasOwnProperty("1")) {
        var k = a["1"];
        (function(a) { var b = c.find(".pack1");
          b.text(a.name + " ({0})".format(a.formattedPrice)).clickExcl(function() { Sound.click();
            ghg4.ghg5("supporter:pack 1 clicked");
            SupportPacks.buy(a.name, function() { b.text(a.name + " ({0}) - purchased!".localize().format(a.formattedPrice)).effect("pulsate", { times: 2 }) }) }) })(k);
        b++
      }
      a.hasOwnProperty("2") && (k = a["2"], function(a) { var b = c.find(".pack2");
        b.text(a.name + " ({0})".format(a.formattedPrice));
        b.clickExcl(function() { Sound.click();
          ghg4.ghg5("supporter:pack 2 clicked");
          SupportPacks.buy(a.name, function() { b.text(a.name + " ({0}) - purchased!".localize().format(a.formattedPrice)).effect("pulsate", { times: 2 }) }) }) }(k), b++);
      (2 == b || GameFlags.ghg6) && c.find(".packOptions").fadeIn()
    });
    c.gdDialog({
      popout: !0,
      close: !0,
      onClose: function() {
        a && GameManager.removeFromActiveNotifications(a);
        GameManager.resume(!0);
        b && b()
      }
    })
  }
})();
