(function() {
  function a(a, d, k) {
    var m = $("#mainMenuBanner");
    b = m;
    var p = m.find(".bannerImage");
    p.off("load error");
    p.on("load", function() { c && m.css({ visibility: "visible", opacity: 0 }).show().transit({ opacity: 1 }, 300) });
    p.on("error", function() { c = !1;
      m.hide() });
    p.attr("src", d);
    m.clickExclOnce(function() { Sound.click();
      f = !0;
      PlatformShim.openUrlExternal(k);
      m.transit({ opacity: 0 }, 200, function() { c = !1;
        m.hide() }) });
    m.find(".bannerClose").off("click").clickExcl(function(b) {
      b.stopPropagation();
      Sound.click();
      showConfirmDismissBanner(function() {
        DataStore.setValue("banner-dismissed:" +
          a, !0);
        m.transit({ opacity: 0 }, 200, function() { c = !1;
          m.hide() })
      })
    })
  }
  var b, c = !1,
    f = !1,
    d = null,
    k = !1,
    m = !1;
  (function(a) { k ? a(d) : $.ajax({ type: "GET", url: "http://cloudfiles.greenheartgames.com/gdt-banner.json", dataType: "json", cache: !0, timeout: 7E3 }).done(function(b) { a(b) }).fail(function() { a(null) }) })(function(a) { k = !0;
    d = a;
    m && UI.showMainMenuBanner() });
  UI.showMainMenuBanner = function() {
    if (!c && !f && !Localization.isRTLLanguage())
      if (d) {
        m = !1;
        c = !0;
        var b = d["banner-id"];
        if (DataStore.getValue("banner-dismissed:" + b)) c = !1;
        else {
          var g;
          a: { g = d; var k = (GameManager.getPreferredLanguage() || "").toLowerCase(); if (k) { var q = "banner-image-url-" + k; if (g[q]) { g = g[q]; break a } k = "banner-image-url-" + k.split("-")[0]; if (g[k]) { g = g[k]; break a } } g = g["banner-image-url"] } a(b, g, d["target-url"])
        }
      } else m = !0
  };
  UI.hideMainMenuBanner = function() { b && b.hide();
    c = m = !1 };
  showConfirmDismissBanner = function(a) {
    $("#dismissBannerDialog").dialog({
      draggable: !1,
      modal: !0,
      resizable: !1,
      show: "fade",
      zIndex: 7E3,
      title: "Attention",
      open: function() {
        $(this).siblings(".ui-dialog-titlebar").remove();
        var b = $(this);
        b.find(".cancelActionButton").clickExclOnce(function() { Sound.click();
          b.dialog("close") });
        b.find(".confirmActionButton").clickExclOnce(function() { Sound.click();
          b.dialog("close");
          a && a() })
      },
      close: function() { $(this).dialog("destroy");
        this.style.cssText = "display:none;" }
    })
  }
})();
