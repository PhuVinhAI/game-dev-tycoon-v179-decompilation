/**
 * Widget đăng ký newsletter (góc main menu) — chỉ hiện khi người chơi đã
 * "gắn bó" (có save vượt năm thứ 3) và chưa từng tắt widget.
 * Gửi email lên API Azure của Greenheart; thành công → tự ẩn vĩnh viễn.
 * LƯU Ý: `showing = !0` là implicit global từ bản gốc — giữ nguyên.
 */
(function() {
  var widgetElement;
  // Chỉ hiện nếu chưa bị tắt và có ít nhất một save qua năm thứ 3
  UI.showNewsletterWidget = function() { if (!UI.isNewsletterWidgetDisabled()) { var saveGames = GameManager.getSaveGames();
      saveGames && saveGames.first(function(saveGame) { return saveGame && saveGame.currentWeek && 3 < Company.getDate(saveGame.currentWeek).year }) && UI._showNewsletterWidget() } };
  UI.isNewsletterWidgetDisabled = function() { return DataStore.getValue("isNewsletterWidgetDisabled") };
  UI.disableNewsletterWidget = function() { DataStore.setValue("isNewsletterWidgetDisabled", !0) };
  UI._showNewsletterWidget = function() {
    widgetElement = $("#newsletterSignup");
    widgetElement.clearQueue();
    showing = !0;
    widgetElement.find(".newsletterIconText").removeAttr("style").text("Sign up to our newsletter".localize());
    // Nút X: tắt vĩnh viễn widget
    widgetElement.find(".deleteButton").clickExcl(function() { UI.disableNewsletterWidget();
      widgetElement.transit({ opacity: 0 }, 400);
      setTimeout(function() { widgetElement.hide() }, 400) });
    widgetElement.find(".orangeButton").clickExcl(function() { submitSignup(widgetElement) });
    widgetElement.find("input").on("focus", function(event) { $(document).click(function(event) { widgetElement.removeClass("active");
        event.stopPropagation() });
      widgetElement.click(function(event) { event.stopPropagation() }) });
    widgetElement.on("mouseenter mouseleave touchstart", function(event) {
      var isActive =
        $(this).find("input").is(":focus") || "mouseenter" === event.type || "touchstart" === event.type;
      $(this).toggleClass("active", isActive)
    });
    0 < widgetElement.length && (widgetElement.css("opacity", 0).show(), widgetElement.transit({ opacity: 1 }, 400))
  };
  UI.closeNewsletterWidget = function() { widgetElement && widgetElement.hide() };
  // Gửi email đăng ký; "1" = thành công (hiện thông báo xanh rồi tự ẩn),
  // ngược lại server trả chuỗi lỗi → hiện đỏ rồi cho nhập lại
  var submitSignup = function(widget) {
    widget.removeClass("active").off("mouseenter mouseleave touchstart").find(".newsletterIconText").text("Signing up...".localize()).css({ width: "auto", "margin-right": "10px" });
    widget.children().effect("pulsate", { times: 10 }, 1500);
    var email = widget.find("input").val();
    $.ajax({
      type: "GET",
      url: "http://greenback.azurewebsites.net/api/newsletter/subscribe",
      data: { list: "bpgZ4tZtAeBVss3M0t0PSA", email: email, "boolean": "true" },
      cache: !1
    }).complete(function(response) {
      response = response.responseText;
      widget.children().stop(!0, !0).css("opacity", "");
      "1" == response ? (widget.find(".newsletterIconText").text("Signup successful!".localize()).typewrite({ delay: 20 }), widget.css("color", "darkgreen"), setTimeout(function() { widget.children().effect("pulsate", { times: 2 }, 400) }, 1500), setTimeout(function() { widget.transit({ opacity: 0 }, 500).hide();
          UI.disableNewsletterWidget() },
        2500)) : (widget.find(".newsletterIconText").text(response).typewrite({ delay: 20 }), widget.css("color", "red"), setTimeout(function() { widget.children().effect("pulsate", { times: 2 }, 400) }, 1500), setTimeout(function() { widget.find(".newsletterIconText").text("");
        widget.removeAttr("style");
        UI._showNewsletterWidget() }, 2500))
    })
  }
})();
