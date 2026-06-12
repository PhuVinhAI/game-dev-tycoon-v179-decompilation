/**
 * Banner quảng bá ở main menu — tải cấu hình từ
 * cloudfiles.greenheartgames.com/gdt-banner.json (id, ảnh theo ngôn ngữ, link).
 * Click banner → mở link ngoài; nút X → dialog xác nhận rồi ghi nhớ đã tắt
 * (key "banner-dismissed:<id>" trong DataStore). Không hiện với ngôn ngữ RTL.
 * LƯU Ý: showConfirmDismissBanner là implicit global từ bản gốc — giữ nguyên.
 */
(function() {
  // Gắn ảnh + sự kiện click/đóng cho phần tử #mainMenuBanner rồi fade in
  function showBanner(bannerId, imageUrl, targetUrl) {
    var banner = $("#mainMenuBanner");
    bannerElement = banner;
    var image = banner.find(".bannerImage");
    image.off("load error");
    image.on("load", function() { isShowing && banner.css({ visibility: "visible", opacity: 0 }).show().transit({ opacity: 1 }, 300) });
    image.on("error", function() { isShowing = !1;
      banner.hide() });
    image.attr("src", imageUrl);
    banner.clickExclOnce(function() { Sound.click();
      wasClicked = !0;
      PlatformShim.openUrlExternal(targetUrl);
      banner.transit({ opacity: 0 }, 200, function() { isShowing = !1;
        banner.hide() }) });
    banner.find(".bannerClose").off("click").clickExcl(function(event) {
      event.stopPropagation();
      Sound.click();
      showConfirmDismissBanner(function() {
        DataStore.setValue("banner-dismissed:" +
          bannerId, !0);
        banner.transit({ opacity: 0 }, 200, function() { isShowing = !1;
          banner.hide() })
      })
    })
  }
  var bannerElement, isShowing = !1,
    wasClicked = !1,
    bannerData = null,
    isFetched = !1,
    showRequested = !1;
  // Tải gdt-banner.json ngay khi load file; nếu UI đã yêu cầu hiện trước khi
  // tải xong (showRequested) thì hiện luôn sau khi có dữ liệu
  (function(deliver) { isFetched ? deliver(bannerData) : $.ajax({ type: "GET", url: "http://cloudfiles.greenheartgames.com/gdt-banner.json", dataType: "json", cache: !0, timeout: 7E3 }).done(function(response) { deliver(response) }).fail(function() { deliver(null) }) })(function(fetchedData) { isFetched = !0;
    bannerData = fetchedData;
    showRequested && UI.showMainMenuBanner() });
  UI.showMainMenuBanner = function() {
    if (!isShowing && !wasClicked && !Localization.isRTLLanguage())
      if (bannerData) {
        showRequested = !1;
        isShowing = !0;
        var bannerId = bannerData["banner-id"];
        if (DataStore.getValue("banner-dismissed:" + bannerId)) isShowing = !1;
        else {
          // Chọn ảnh theo ngôn ngữ: thử "banner-image-url-<lang>" đầy đủ,
          // rồi phần gốc trước dấu "-" (vd "pt-br" → "pt"), cuối cùng là ảnh mặc định
          var imageSource;
          resolveImage: { imageSource = bannerData; var lang = (GameManager.getPreferredLanguage() || "").toLowerCase(); if (lang) { var langKey = "banner-image-url-" + lang; if (imageSource[langKey]) { imageSource = imageSource[langKey]; break resolveImage } langKey = "banner-image-url-" + lang.split("-")[0]; if (imageSource[langKey]) { imageSource = imageSource[langKey]; break resolveImage } } imageSource = imageSource["banner-image-url"] } showBanner(bannerId, imageSource, bannerData["target-url"])
        }
      } else showRequested = !0
  };
  UI.hideMainMenuBanner = function() { bannerElement && bannerElement.hide();
    isShowing = showRequested = !1 };
  // Dialog xác nhận tắt banner (implicit global — file khác có thể gọi)
  showConfirmDismissBanner = function(onConfirm) {
    $("#dismissBannerDialog").dialog({
      draggable: !1,
      modal: !0,
      resizable: !1,
      show: "fade",
      zIndex: 7E3,
      title: "Attention".localize(),
      open: function() {
        $(this).siblings(".ui-dialog-titlebar").remove();
        var dialog = $(this);
        dialog.find(".cancelActionButton").clickExclOnce(function() { Sound.click();
          dialog.dialog("close") });
        dialog.find(".confirmActionButton").clickExclOnce(function() { Sound.click();
          dialog.dialog("close");
          onConfirm && onConfirm() })
      },
      close: function() { $(this).dialog("destroy");
        this.style.cssText = "display:none;" }
    })
  }
})();
