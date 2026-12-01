import { MOD_DIR, tagMod } from "./state.js";
import { generateReviewCircle } from "./review-circle.js";

export function installContracts() {
  function buildRequirementRow(label, value) {
    return $(
      '<div class="tm-contract-requirement-item"><div class="tm-contract-requirement-item-label">' +
        label +
        ':</div><div class="tm-contract-requirement-item-value">' +
        value +
        "</div></div>"
    );
  }

  function getPublisherName(description) {
    return description.substr("Publisher: {0}".localize().format("").length);
  }

  tagMod.patch(UI, "showFindContractWorkMenu", function () {
    const modalContainer = $("#findContractWorkWindow").parent();
    modalContainer.css("width", "500px").css("left", parseInt(modalContainer.css("left")) + 50 + "px");

    let gameContracts = null;
    const availableContracts = ProjectContracts.getAvailable(
      GameManager.company,
      GameManager.uiSettings.selectedContractType
    );

    if (GameManager.uiSettings.selectedContractType == "generic") {
      gameContracts = availableContracts;
      tagMod.setupSingleContainerListDisplay(
        $("#contractSliderContainer"),
        gameContracts,
        function (contract, contractIndex) {
          const detailPanel = $(
            '<div class="tm-list-content"><div class="tm-contract-title"></div><div class="tm-contract-desc"></div>' +
              '<div class="tm-contract-point-reqs pointDisplayContainer"></div><div class="tm-contract-requirements"></div></div>'
          );
          const titleElement = detailPanel.find(".tm-contract-title");
          const descriptionElement = detailPanel.find(".tm-contract-desc");
          const pointsElement = detailPanel.find(".tm-contract-point-reqs");
          const requirementsElement = detailPanel.find(".tm-contract-requirements");

          titleElement.text(contract.name);
          descriptionElement.text(contract.description);
          if (contract.size === "enterprise") {
            detailPanel.addClass("tm-enterprise-detail");
            titleElement.prepend(
              $('<div class="tm-contract-tier"></div>')
                .append(
                  '<span class="tag-core-medallion tag-glyph-enterprise" aria-hidden="true"></span>'
                )
                .append($("<span></span>").text("Enterprise Contract".localize("contract tier")))
            );
          }

          if (contract.requiredD) {
            pointsElement.append(
              '<div class="pointsDisplay designPoints pointsShowLabel">' + contract.requiredD + "</div>"
            );
          }
          if (contract.requiredT) {
            pointsElement.append(
              '<div class="pointsDisplay technologyPoints pointsShowLabel">' +
                contract.requiredT +
                "</div>"
            );
          }
          if (contract.weeksToFinish) {
            requirementsElement.append(
              buildRequirementRow(
                "Time".localize(),
                "{0} Weeks".localize().format(contract.weeksToFinish)
              )
            );
          }
          if (contract.payment) {
            requirementsElement.append(
              buildRequirementRow(
                "Pay".localize(),
                '<div class="green">' + UI.getShortNumberString(contract.payment) + "</div>"
              )
            );
          }
          if (contract.penalty) {
            requirementsElement.append(
              buildRequirementRow(
                "Penalty".localize(),
                '<div class="red">' + UI.getShortNumberString(contract.penalty) + "</div>"
              )
            );
          }

          detailPanel.append('<div class="cardId" style="display:none">' + contractIndex + "</div>");
          return detailPanel;
        },
        function (contract, contractIndex) {
          if (contract.size !== "enterprise") return true;
          return $(
            '<div class="btn-tm-action btn-tm-action-light btn-tm-list-select tm-enterprise-list-item"></div>'
          )
            .toggleClass("selected", contractIndex === 0)
            .append('<span class="tag-core-medallion tag-glyph-enterprise" aria-hidden="true"></span>')
            .append($("<span></span>").text(contract.name));
        }
      );
    } else {
      gameContracts = availableContracts;
      const sidePanelContainer = $("#findContractWorkWindow").parent();
      sidePanelContainer.append(
        '<div class="tm-modal-side-panel tm-modal-side-panel-left"><div class="tm-modal-title">{0}</div><div class="tm-contract-game-list tm-modal-side-panel-content"></div></div>'.format(
          "Game Contracts".localize()
        )
      );

      $("#findContractWorkWindow .windowTitle")
        .removeClass("windowTitle")
        .addClass("tm-modal-title has-subtitle")
        .html('<div class="tm-modal-title-main"></div><div class="tm-modal-title-sub"></div>');

      tagMod.setupListDisplay(
        sidePanelContainer.find(".tm-contract-game-list"),
        $("#contractSliderContainer"),
        gameContracts,
        function (contract, contractIndex) {
          const publisherName = getPublisherName(contract.description);
          const gameSizeLabel = contract.gameSize
            ? General.getGameSizeLabel(contract.gameSize)
            : "Any".localize();
          const platformLabel = contract.platform ? contract.platform : "Any".localize();
          contract.disabled = false;

          $("#findContractWorkWindow .tm-modal-title-main").text(contract.name);
          $("#findContractWorkWindow .tm-modal-title-sub").text(publisherName);

          const detailPanel = $(
            (
              '<div class="tm-list-content"><div class="tm-contract-row"><div class="tm-contract-rating"></div><div class="tm-contract-pitch"></div></div>' +
              '<div class="tm-contract-row"><div class="tm-contract-req-aud"><div class="tm-contract-row-title">{0}</div><div class="tm-contract-requirements"></div><div class="tm-contract-audience"></div></div>' +
              '<div class="tm-contract-platforms-wrapper"><div class="tm-contract-row-title">{1}</div><div class="tm-contract-platforms"></div></div></div></div>'
            ).format("Conditions".localize(), "Platforms".localize())
          );

          const ratingElement = detailPanel.find(".tm-contract-rating");
          const pitchElement = detailPanel.find(".tm-contract-pitch");
          const requirementsElement = detailPanel.find(".tm-contract-requirements");
          const audienceElement = detailPanel.find(".tm-contract-audience");
          const platformsElement = detailPanel.find(".tm-contract-platforms");

          generateReviewCircle(ratingElement, 120, contract.minScore, true, ["#408400", "#a5cf00"]);
          pitchElement.html(
            UI.getHtmlText(
              "Dear {0},\n\nWe here at {1} have an offer to help develop a {2} {3} game on {4} platform for {5} royalties.\n\nThank You."
                .localize()
                .format(
                  GameManager.company.name,
                  publisherName,
                  gameSizeLabel,
                  contract.genre != null ? contract.genre : "",
                  platformLabel,
                  tagMod.toPercent(contract.royaltyRate)
                )
            )
          );

          if (contract.topic) {
            const topic = Topics.topics.first(function (candidate) {
              return candidate.id === contract.topic;
            });
            const topicRow = buildRequirementRow("Topic".localize(), contract.topic);
            requirementsElement.append(topicRow);
            if (GameManager.company.topics.indexOf(topic) == -1) {
              topicRow
                .find(".tm-contract-requirement-item-value")
                .append(' <span class="red">(Not Avail.)</span>'.localize());
              contract.disabled = true;
            }
          }

          if (contract.genre) {
            requirementsElement.append(buildRequirementRow("Genre".localize(), contract.genre));
          }
          requirementsElement.append(buildRequirementRow("Game Size".localize(), gameSizeLabel));
          requirementsElement.append(
            buildRequirementRow(
              "Royalties".localize(),
              '<div class="green">' + tagMod.toPercent(contract.royaltyRate) + "</div>"
            )
          );
          if (contract.payment) {
            requirementsElement.append(
              buildRequirementRow(
                "Up-front Pay".localize(),
                '<div class="red">' + UI.getShortNumberString(contract.payment) + "</div>"
              )
            );
          }
          if (contract.penalty) {
            requirementsElement.append(
              buildRequirementRow(
                "Penalty".localize(),
                '<div class="red">' + UI.getShortNumberString(contract.penalty) + "</div>"
              )
            );
          }

          if (contract.gameAudience) {
            const audienceImage = MOD_DIR + "Img/Ratings/" + contract.gameAudience + ".png";
            audienceElement.append('<img class="tm-audience-rating" src="' + audienceImage + '" />');
          }

          if (contract.platform) {
            const platform = Platforms.allPlatforms.first(function (candidate) {
              return candidate.id === contract.platform;
            });
            if (platform) {
              const platformImage = Platforms.getPlatformImage(
                platform,
                GameManager.company.currentWeek
              );
              const hasLicense = GameManager.company.licencedPlatforms.indexOf(platform) != -1;
              let platformName = platform.name;
              if (!hasLicense) {
                platformName += " <span class='red'>({0})</span>".format("No License".localize());
                contract.disabled = true;
                contract.tryEnable = function (callback) {
                  if (contract.topic) {
                    const requiredTopic = Topics.topics.first(function (candidate) {
                      return candidate.id === contract.topic;
                    });
                    if (GameManager.company.topics.indexOf(requiredTopic) == -1) {
                      return false;
                    }
                  }
                  UI.buyPlatform(platform.name, callback);
                  return false;
                };
              }
              platformsElement.append(
                '<div class="tm-platform"><div class="tm-platform-img"><img src="' +
                  platformImage +
                  '" /></div><div class="tm-platform-label">' +
                  platformName +
                  "</div></div>"
              );
            }
          } else {
            platformsElement.append(
              '<div class="tm-platform"><div class="tm-platform-img"><img src="./images/platforms/any.png" /></div><div class="tm-platform-label">{0}</div></div>'.format(
                "Any".localize()
              )
            );
          }

          detailPanel.append('<div class="cardId" style="display:none">' + contractIndex + "</div>");
          return detailPanel;
        },
        function (contract, listIndex) {
          const listItem = $(
            '<div class="btn-tm-action btn-tm-action-light btn-tm-list-select' +
              (listIndex == 0 ? " selected" : "") +
              ' tm-game-item"><div class="tm-game-item-rating"></div><div class="tm-game-item-title-wrapper"><div class="tm-game-item-title"></div><div class="tm-game-item-subtitle"></div></div><div class="tm-game-item-platform"></div></div>'
          );
          const ratingElement = listItem.find(".tm-game-item-rating");
          const titleElement = listItem.find(".tm-game-item-title");
          const subtitleElement = listItem.find(".tm-game-item-subtitle");
          const platformElement = listItem.find(".tm-game-item-platform");
          const publisherName = getPublisherName(contract.description);

          generateReviewCircle(ratingElement, 50, contract.minScore, true, ["#408400", "#a5cf00"]);
          titleElement.text(contract.name);
          subtitleElement.text(publisherName);

          if (contract.platform) {
            const platform = Platforms.allPlatforms.first(function (candidate) {
              return candidate.id === contract.platform;
            });
            if (platform) {
              const platformImage = Platforms.getPlatformImage(
                platform,
                GameManager.company.currentWeek
              );
              platformElement.html('<img src="' + platformImage + '" />');
            }
          } else {
            platformElement.html('<img src="./images/platforms/any.png" />');
          }

          return listItem;
        }
      );
    }

    const contractWindow = $("#findContractWorkWindow");
    contractWindow.find(".okButton").addClass("tag-glyph-action tag-glyph-check");
    contractWindow.find(".okButton").clickExclOnce(function () {
      Sound.click();
      const selectedIndex = $("#findContractWorkWindow").find(".cardId").text();
      if (selectedIndex == null) {
        return;
      }

      const selectedContract = gameContracts[parseInt(selectedIndex, 10)];
      if (!selectedContract) {
        return;
      }

      if (selectedContract.disabled) {
        if (selectedContract.tryEnable) {
          selectedContract.tryEnable(function () {
            contractWindow.dialog("close");
            GameManager.startContract(selectedContract);
          });
        } else {
          contractWindow.find(".okButton").parent().effect("shake", { times: 2, distance: 5 }, 50);
        }
        return;
      }

      contractWindow.dialog("close");
      GameManager.startContract(selectedContract);
    });
  });
}
