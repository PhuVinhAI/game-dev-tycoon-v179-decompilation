/**
 * UI.showMarketingList — dialog chọn chiến dịch marketing cho game hiện tại
 * (slider các Missions.MarketingMissions). Đủ tiền → executePublishingMission;
 * thiếu tiền → rung nút OK.
 */

import { UI } from "../init.js";
import { Missions } from "../../../domain/simulation/missions.js";
import { GameManager } from "../../../core/game-manager.js";
import { PlatformShim } from "../../../core/platform-shim.js";
import { Sound } from "../../../core/sound.js";

(function () {
  UI.showMarketingList = function (notification, onClosed) {
    const marketingMissions = Missions.MarketingMissions;
    $(".selectionOverlayContainer").hide();
    const picker = $("#marketingPicker"),
      modalOptions = {
        disableCheckForNotifications: true,
        close: true,
        onClose: function () {
          GameManager.removeFromActiveNotifications(notification);
          GameManager.resume(true);
          onClosed && onClosed();
        },
      },
      textElement = picker.find(".marketingPickerText"),
      gameTitle = GameManager.company.currentGame ? GameManager.company.currentGame.title : "";
    textElement.text("How do you want to market {0}?".localize().format(gameTitle));
    const sliderContainer = picker.find(".marketingSliderContainer");
    sliderContainer.empty();
    const slider = $('<div class="marketingVariationContainer royalSlider rsDefaultInv"></div>');
    sliderContainer.append(slider);
    const template = $("#genericMarketingTemplate");
    for (let i = 0; i < marketingMissions.length; i++) {
      let mission = marketingMissions[i],
        card = template.clone();
      card.find(".marketingTitle").text(mission.name);
      card.find(".marketingShortTitle").text(mission.shortName);
      card.find(".marketingDescription").text(mission.description);
      card
        .find(".marketingCashCost")
        .text("Costs: {0}".localize().format(UI.getShortNumberString(mission.cost)));
      slider.append(card);
    }
    PlatformShim.ISWIN8
      ? slider.gdSlider()
      : (modalOptions.onOpen = function () {
          slider.gdSlider();
        });
    picker.find(".okButton").clickExcl(function () {
      Sound.click();
      const selectedTitle = picker.find(".rsActiveSlide").find(".marketingTitle").text(),
        selectedMission = Missions.MarketingMissions.first(function (candidate) {
          return candidate.name == selectedTitle;
        });
      // Đủ tiền thì chạy chiến dịch, không thì rung nút báo lỗi
      GameManager.company.cash >= selectedMission.cost
        ? (Missions.executePublishingMission(GameManager.company, selectedMission), UI.closeModal())
        : picker.find(".centeredButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50);
    });
    UI.showModalContent("#marketingPicker", modalOptions);
  };
})();
