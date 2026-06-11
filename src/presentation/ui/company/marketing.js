/**
 * UI.showMarketingList — dialog chọn chiến dịch marketing cho game hiện tại
 * (slider các Missions.MarketingMissions). Đủ tiền → executePublishingMission;
 * thiếu tiền → rung nút OK.
 */
(function() {
  UI.showMarketingList = function(notification, onClosed) {
    var marketingMissions = Missions.MarketingMissions;
    $(".selectionOverlayContainer").hide();
    var picker = $("#marketingPicker"),
      modalOptions = { disableCheckForNotifications: !0, close: !0, onClose: function() { GameManager.removeFromActiveNotifications(notification);
          GameManager.resume(!0);
          onClosed && onClosed() } },
      textElement = picker.find(".marketingPickerText"),
      gameTitle = GameManager.company.currentGame ? GameManager.company.currentGame.title : "";
    textElement.text("How do you want to market {0}?".localize().format(gameTitle));
    var sliderContainer = picker.find(".marketingSliderContainer");
    sliderContainer.empty();
    var slider = $('<div class="marketingVariationContainer royalSlider rsDefaultInv"></div>');
    sliderContainer.append(slider);
    var template = $("#genericMarketingTemplate");
    for (var i = 0; i < marketingMissions.length; i++) { var mission = marketingMissions[i],
        card = template.clone();
      card.find(".marketingTitle").text(mission.name);
      card.find(".marketingShortTitle").text(mission.shortName);
      card.find(".marketingDescription").text(mission.description);
      card.find(".marketingCashCost").text("Costs: {0}".localize().format(UI.getShortNumberString(mission.cost)));
      slider.append(card) } PlatformShim.ISWIN8 ? slider.gdSlider() : modalOptions.onOpen = function() { slider.gdSlider() };
    picker.find(".okButton").clickExcl(function() {
      Sound.click();
      var selectedTitle = picker.find(".rsActiveSlide").find(".marketingTitle").text(),
        selectedMission = Missions.MarketingMissions.first(function(candidate) { return candidate.name == selectedTitle });
      // Đủ tiền thì chạy chiến dịch, không thì rung nút báo lỗi
      GameManager.company.cash >= selectedMission.cost ? (Missions.executePublishingMission(GameManager.company, selectedMission), UI.closeModal()) : picker.find(".centeredButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50)
    });
    UI.showModalContent("#marketingPicker", modalOptions)
  }
})();
