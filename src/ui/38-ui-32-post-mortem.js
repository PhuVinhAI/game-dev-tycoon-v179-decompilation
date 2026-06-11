(function() {
  var a;
  UI.showNewsletterWidget = function() { if (!UI.isNewsletterWidgetDisabled()) { var a = GameManager.getSaveGames();
      a && a.first(function(a) { return a && a.currentWeek && 3 < Company.getDate(a.currentWeek).year }) && UI._showNewsletterWidget() } };
  UI.isNewsletterWidgetDisabled = function() { return DataStore.getValue("isNewsletterWidgetDisabled") };
  UI.disableNewsletterWidget = function() { DataStore.setValue("isNewsletterWidgetDisabled", !0) };
  UI._showNewsletterWidget = function() {
    a = $("#newsletterSignup");
    a.clearQueue();
    showing = !0;
    a.find(".newsletterIconText").removeAttr("style").text("Sign up to our newsletter".localize());
    a.find(".deleteButton").clickExcl(function() { UI.disableNewsletterWidget();
      a.transit({ opacity: 0 }, 400);
      setTimeout(function() { a.hide() }, 400) });
    a.find(".orangeButton").clickExcl(function() { b(a) });
    a.find("input").on("focus", function(b) { $(document).click(function(b) { a.removeClass("active");
        b.stopPropagation() });
      a.click(function(a) { a.stopPropagation() }) });
    a.on("mouseenter mouseleave touchstart", function(a) {
      a =
        $(this).find("input").is(":focus") || "mouseenter" === a.type || "touchstart" === a.type;
      $(this).toggleClass("active", a)
    });
    0 < a.length && (a.css("opacity", 0).show(), a.transit({ opacity: 1 }, 400))
  };
  UI.closeNewsletterWidget = function() { a && a.hide() };
  var b = function(a) {
    a.removeClass("active").off("mouseenter mouseleave touchstart").find(".newsletterIconText").text("Signing up...".localize()).css({ width: "auto", "margin-right": "10px" });
    a.children().effect("pulsate", { times: 10 }, 1500);
    var b = a.find("input").val();
    $.ajax({
      type: "GET",
      url: "http://greenback.azurewebsites.net/api/newsletter/subscribe",
      data: { list: "bpgZ4tZtAeBVss3M0t0PSA", email: b, "boolean": "true" },
      cache: !1
    }).complete(function(b) {
      b = b.responseText;
      a.children().stop(!0, !0).css("opacity", "");
      "1" == b ? (a.find(".newsletterIconText").text("Signup successful!".localize()).typewrite({ delay: 20 }), a.css("color", "darkgreen"), setTimeout(function() { a.children().effect("pulsate", { times: 2 }, 400) }, 1500), setTimeout(function() { a.transit({ opacity: 0 }, 500).hide();
          UI.disableNewsletterWidget() },
        2500)) : (a.find(".newsletterIconText").text(b).typewrite({ delay: 20 }), a.css("color", "red"), setTimeout(function() { a.children().effect("pulsate", { times: 2 }, 400) }, 1500), setTimeout(function() { a.find(".newsletterIconText").text("");
        a.removeAttr("style");
        UI._showNewsletterWidget() }, 2500))
    })
  }
})();
