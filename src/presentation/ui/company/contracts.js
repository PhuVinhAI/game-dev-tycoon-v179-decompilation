/**
 * Menu tìm hợp đồng (contract work + hợp đồng publisher dạng "gameContract"):
 * dựng card slider từ ProjectContracts.getAvailable. Card publisher hiển thị
 * topic/platform yêu cầu; thiếu license platform → disabled kèm tryEnable
 * (mở dialog mua license). Bấm OK → GameManager.startContract.
 */

import { UI } from "../init.js";
import { Topics } from "../../../domain/content/topics.js";
import { GameManager } from "../../../core/game-manager.js";
import { General } from "../../../domain/simulation/general.js";
import { Platforms } from "../../../domain/content/platforms.js";
import { ProjectContracts } from "../../../domain/simulation/project-contracts.js";
import { Notification, NotificationType } from "../../../domain/models/notification.js";
import { Sound } from "../../../core/sound.js";
import { PlatformShim } from "../../../core/platform-shim.js";

(function () {
  let buildContractCard, buildGameContractCard, availableContracts;

  // Card hợp đồng thường (design/tech points, hạn tuần, tiền công, phạt)
  ((buildContractCard = function (contract) {
    if ("gameContract" === contract.type) return buildGameContractCard(contract);
    const card = $("#contractTemplate").clone();
    card.removeAttr("id");
    card.find(".contract.name").text(contract.name);
    const fontSize = UI._getMaxFontSize(
      "bold {0}pt {1}",
      UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
      26,
      7,
      460,
      60,
      [contract.name]
    );
    26 > fontSize && card.find(".contract.name").css("font-size", fontSize + "pt");
    card
      .find(".sliderTabCaption")
      .append($("<span>{0}</span>".format(contract.shortName ? contract.shortName : contract.name)));
    card.find(".contract.description").html(UI.getHtmlText(contract.description));
    contract.payment &&
      card
        .find(".contract.payment")
        .text("Pay: {0}".localize().format(UI.getShortNumberString(contract.payment)));
    contract.penalty &&
      card
        .find(".contract.penalty")
        .text("Penalty: {0}".localize().format(UI.getShortNumberString(contract.penalty)));
    contract.requiredD && card.find(".contract.designPoints").text(contract.requiredD);
    contract.requiredT && card.find(".contract.technologyPoints").text(contract.requiredT);
    contract.weeksToFinish &&
      card.find(".contract.duration").text("{0} weeks".localize().format(contract.weeksToFinish));
    contract.size &&
      ("medium" === contract.size
        ? (card.find(".contract.designPoints").addClass("medium"),
          card.find(".contract.technologyPoints").addClass("medium"))
        : "large" === contract.size &&
          (card.find(".contract.designPoints").addClass("large"),
          card.find(".contract.technologyPoints").addClass("large")));
    return card;
  }),
    // Card hợp đồng publisher: yêu cầu topic/size/audience/platform + royalty
    (buildGameContractCard = function (contract) {
      const card = $("#gameContractTemplate").clone();
      card.removeAttr("id");
      card.find(".contract.name").text(contract.name);
      if (contract.topic) {
        const topic = Topics.topics.first(function (candidate) {
          return candidate.id === contract.topic;
        });
        -1 == GameManager.company.topics.indexOf(topic) &&
          (card
            .find(".contract.topicNotResearched")
            .text("{0} not researched".localize().format(topic.name)),
          (contract.disabled = true));
      }
      card
        .find(".sliderTabCaption")
        .append($("<span>{0}</span>".format(contract.shortName ? contract.shortName : contract.name)));
      card.find(".contract.description").html(UI.getHtmlText(contract.description));
      let reqsText = "Min Score: {0}".localize().format(contract.minScore);
      contract.gameSize &&
        (reqsText +=
          "\n" + "Game Size:".localize() + " " + General.getGameSizeLabel(contract.gameSize));
      contract.gameAudience &&
        (reqsText +=
          "\n" + "Target Audience:".localize() + " " + General.getAudienceLabel(contract.gameAudience));
      card.find(".contract.reqs").html(UI.getHtmlText(reqsText));
      card
        .find(".contract.royaltyRate")
        .text("Royalties: {0}%".localize().format(Math.floor(100 * contract.royaltyRate)));
      card
        .find(".contract.payment")
        .text("Up-front Pay: {0}".localize().format(UI.getShortNumberString(contract.payment)));
      card
        .find(".contract.penalty")
        .text("Penalty: {0}".localize().format(UI.getShortNumberString(contract.penalty)));
      if (contract.platform) {
        const platform = Platforms.getPlatformById
          ? Platforms.getPlatformById(contract.platform)
          : Platforms.allPlatforms.first(function (candidate) {
              return candidate.id === contract.platform;
            });
        if (platform) {
          const platformImage = Platforms.getPlatformImage(platform, GameManager.company.currentWeek);
          card.find(".contract.platform").attr("src", platformImage);
          let hasLicense = -1 != GameManager.company.licencedPlatforms.indexOf(platform),
            label = platform.name;
          // Chưa có license: disable + tryEnable mở dialog mua license platform
          hasLicense ||
            ((label += " (no license)".localize()),
            (contract.disabled = true),
            (contract.tryEnable = function (onReady) {
              if (contract.topic) {
                const requiredTopic = Topics.topics.first(function (candidate) {
                  return candidate.id === contract.topic;
                });
                if (-1 == GameManager.company.topics.indexOf(requiredTopic)) return false;
              }
              UI.buyPlatform(platform.name, onReady);
              return false;
            }));
          card.find(".contract.platformLabel").text(label);
          hasLicense || card.find(".contract.platformLabel").addClass("red");
        }
      }
      return card;
    }));
  UI.showFindContractWorkMenu = function (notification, onClosed) {
    let slider, i;

    const company = GameManager.company;
    availableContracts = ProjectContracts.getAvailable(
      company,
      GameManager.uiSettings.selectedContractType
    );
    // Không có hợp đồng nào → báo bằng notification thay vì mở dialog rỗng
    if (0 == availableContracts.length)
      (company.activeNotifications.remove(notification),
        company.notifications.push(
          new Notification(
            "Contracts".localize("heading"),
            "There are no contracts currently available.".localize(),
            { type: NotificationType.AutoPopup }
          )
        ),
        GameManager.showPendingNotifications(onClosed));
    else {
      const dialog = $("#findContractWorkWindow"),
        container = dialog.find("#contractSliderContainer");
      container.empty();
      for (
        slider = $('<div class="contractSlider royalSlider rsDefaultInv"></div>'), i = 0;
        i < availableContracts.length;
        i++
      ) {
        let card = buildContractCard(availableContracts[i]);
        card.append('<div class="cardId" style="display:none">{0}</div>'.format(i));
        slider.append(card);
      }
      container.append(slider);
      dialog.find(".okButton").clickExcl(function () {
        Sound.click();
        const cardId = slider.find(".rsActiveSlide").find(".cardId").text();
        if (undefined != cardId) {
          const selectedContract = availableContracts[parseInt(cardId)];
          selectedContract &&
            (selectedContract.disabled
              ? selectedContract.tryEnable
                ? selectedContract.tryEnable(function () {
                    dialog.dialog("close");
                    GameManager.startContract(selectedContract);
                  })
                : dialog.find(".okButton").parent().effect("shake", { times: 2, distance: 5 }, 50)
              : (dialog.dialog("close"), GameManager.startContract(selectedContract)));
        }
      });
      PlatformShim.ISWIN8 && slider.gdSlider();
      dialog.gdDialog({
        close: true,
        onClose: function () {
          GameManager.removeFromActiveNotifications(notification);
          GameManager.resume(true);
          onClosed && onClosed();
        },
        onOpen: function () {
          PlatformShim.ISWIN8 || slider.gdSlider();
        },
      });
    }
  };
})();
