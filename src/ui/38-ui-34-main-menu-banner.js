(function() {
  function a(a) { var b = $("<div>"),
      d = a.length - 1;
    a.filter(function(a, c) { var l = "{0} - {1}({2}) - {3}".format(a.name, a.author, a.id, "Version: {0}".localize().format(a.version)),
        g = $(".modMismatchModItem").clone();
      g.text(a.name);
      g.attr("title", l);
      d != c ? g.append(", ") : g.append(" ");
      b.append(g) }); return b }

  function b(b, f) {
    var d = $("#modMismatchDialog").clone();
    if (0 < b.length) { var k = $("#modMismatchTextMissingMods").clone();
      k.append(a(b));
      k.appendTo(d.find("#modMismatchModPrintout")) } 0 < f.length && (k = $("#modMismatchTextAdditionalMods").clone(),
      k.append(a(f)), k.appendTo(d.find("#modMismatchModPrintout")));
    0 < f.length && 0 < b.length && d.find("#modMismatchTextMissingMods").after("<br/>");
    return d
  }
  UI.showModMismatchDialog = function(a, f, d) {
    if (1 > f.length && 1 > d.length) return a();
    var k = b(f, d);
    k.gdDialog({
      close: !1,
      zIndex: 8E3,
      onOpen: function() {
        UI.disableMainMenu();
        k.find(".confirmActionButton").clickExclOnce(function() { Sound.click();
          a();
          k.dialog("close");
          k.dialog("destroy").remove() });
        k.find(".cancelActionButton").clickExclOnce(function() {
          Sound.click();
          SplashScreen.reshow();
          k.dialog("close");
          k.dialog("destroy").remove()
        })
      },
      onClose: function() { UI.enableMainMenu();
        k.dialog("destroy").remove() }
    })
  }
})();
