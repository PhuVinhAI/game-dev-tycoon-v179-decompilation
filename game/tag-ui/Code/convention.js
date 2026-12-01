$(function() {
  tagMod.patch(UI, "showConferenceBoothList", function() {
    $("#conferenceBoothPicker .okButton").replaceWith(
      '<div class="okButton selectorButton windowMainActionButton windowLargeOkButton btn-tm-action">' +
      "Choose".localize() + "</div>"
    );

    $("#conferenceBoothPicker .okButton").clickExcl(function() {
      Sound.click();
      var boothName = $("#conferenceBoothPicker .boothTitle").text().trim();
      var selectedBooth = GameManager.company.booths.first(function(booth) {
        return booth.name == boothName;
      });

      if (GameManager.company.cash >= selectedBooth.cost) {
        GameManager.company.conferenceStandFactor = selectedBooth.standFactor;
        GameManager.company.adjustCash(-selectedBooth.cost, selectedBooth.name);
        UI.closeModal();
      } else {
        $("#conferenceBoothPicker .okButton").effect("shake", { times: 2, distance: 5 }, 50);
      }
    });

    tagMod.setupSingleContainerListDisplay(
      $("#conferenceBoothPicker .dialogScreen1ContentContainer"),
      GameManager.company.booths,
      function(booth) {
        var detailPanel = $(
          '<div class="tm-list-content"><img class="tm-convention-select-img" /><div class="tm-marketing-select-title boothTitle"></div>' +
          '<div class="tm-marketing-select-desc"></div><div class="tm-marketing-select-cost"></div></div>'
        );
        var imageElement = detailPanel.find(".tm-convention-select-img");
        var titleElement = detailPanel.find(".tm-marketing-select-title");
        var descriptionElement = detailPanel.find(".tm-marketing-select-desc");
        var costElement = detailPanel.find(".tm-marketing-select-cost");
        var imageSuffix = "";

        switch (booth.name) {
          case "Small Booth".localize():
          case "Medium Booth".localize():
          case "Large Booth".localize():
          case "Custom".localize():
            imageSuffix = "big";
            break;
        }

        imageElement.attr("src", MOD_DIR + "Img/Badges/" + imageSuffix + "-convention-static.png");
        titleElement.text(booth.name);
        descriptionElement.text(booth.description);
        costElement.text("Costs: {0}".localize().format(UI.getShortNumberString(booth.cost)));
        return detailPanel;
      },
      function(booth) {
        return booth.description !== "";
      }
    );
  });

  tagMod.patch(UI, "_startGameConferenceAnimations", function() {
    if (!TechTycoon.getDataStore("TAGMod").settings["insta-convention"]) {
      return;
    }
    var activeTweens = FlippingCounter._activeUITweens;
    for (var tweenIndex = 0; tweenIndex < activeTweens.length; tweenIndex++) {
      activeTweens[tweenIndex].tick(1e9);
    }
  });
});
