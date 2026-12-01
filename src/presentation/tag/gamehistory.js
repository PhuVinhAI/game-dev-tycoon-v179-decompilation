import { MOD_DIR, tagMod } from "./state.js";
import { generateReviewCircle } from "./review-circle.js";

export function installGameHistory() {
  tagMod.patch(UI, "showGameHistory", function (notification, sequelPickerMode, onClose) {
    let games = sequelPickerMode
      ? GameManager.flags.createPack === true
        ? GameManager.company.getPossibleGamesForPack()
        : GameManager.company.getPossibleGamesForSequel()
      : GameManager.company.gameLog;

    games = games.slice();
    if (games.length == 0) {
      return;
    }

    games.sort((left, right) => {
      return left.releaseWeek < right.releaseWeek ? 1 : -1;
    });

    const modalContainer = $("#gameHistoryDialog").parent();
    modalContainer
      .css("width", "520px")
      .css("left", parseFloat(modalContainer.css("left")) + 70 + "px");
    modalContainer.append(
      (
        '<div class="tm-modal-side-panel tm-modal-side-panel-left"><div class="tm-modal-title tm-icon tm-icon-grey-square tm-icon-game-controller-white">{0}</div><div class="tm-modal-side-panel-content tm-game-list"></div></div>' +
        '<div class="tm-modal-side-panel tm-modal-side-panel-right"><div class="tm-modal-title tm-icon tm-icon-grey-square tm-icon-info">{1}</div><div class="tm-game-info-actions"></div><div class="tm-game-info tm-modal-side-panel-content">' +
        '<div class="tm-titled-separator tm-icon tm-icon-gear">{2}</div><div class="tm-game-info-engine"></div>' +
        '<div class="tm-titled-separator tm-icon tm-icon-features">{3}</div><div class="tm-game-info-features tm-feature-list"></div>' +
        '<div class="tm-titled-separator tm-icon tm-icon-hammer">{4}</div><div class="tm-game-info-dev-stages"></div>' +
        '<div class="tm-titled-separator tm-icon tm-icon-insights">{5}</div><div class="tm-game-info-post-mortem"></div></div>'
      ).format(
        "Game History".localize(),
        "Game Info".localize(),
        "Engine".localize(),
        "Features".localize(),
        "Development".localize(),
        "Insights".localize()
      )
    );

    $("#gameHistoryDialog .windowTitle")
      .removeClass("windowTitle")
      .addClass("tm-modal-title has-subtitle")
      .html('<div class="tm-modal-title-main"></div><div class="tm-modal-title-sub"></div>');

    tagMod.setupListDisplay(
      modalContainer.find(".tm-game-list"),
      $("#gameHistoryContent"),
      games,
      function (game, selectedIndex) {
        let platformIndex;

        $("#gameHistoryDialog .tm-modal-title-main").text(game.title);
        $("#gameHistoryDialog .tm-modal-title-sub").text(tagMod.getGameTopicGenreString(game));

        const detailPanel = $(
          (
            '<div class="tm-list-content rsActiveSlide"><div class="tm-contract-row"><div class="tm-contract-rating"></div><div class="tm-game-history-badges"><img class="backdrop" src="' +
            MOD_DIR +
            'Img/Badges/badgesBackdrop.png"></div></div><div class="tm-contract-row"><div class="tm-contract-req-aud"><div class="tm-contract-row-title">{0}</div><div class="tm-contract-requirements"></div><div class="tm-contract-audience"></div></div><div class="tm-contract-platforms-wrapper"><div class="tm-contract-row-title">{1}</div><div class="tm-contract-platforms"></div></div></div></div>'
          ).format("Statistics".localize(), "Platforms".localize())
        );

        const ratingContainer = detailPanel.find(".tm-contract-rating");
        const badgeContainer = detailPanel.find(".tm-game-history-badges");
        const requirementsContainer = detailPanel.find(".tm-contract-requirements");
        const audienceContainer = detailPanel.find(".tm-contract-audience");
        const platformsContainer = detailPanel.find(".tm-contract-platforms");

        let revenue = game.revenue;
        if (revenue == null || isNaN(revenue)) {
          revenue = 0;
        }

        const profit = revenue - game.costs;
        const profitClass = profit >= 0 ? "green" : "red";
        const averageScore = tagMod.getAverageGameScore(game);

        if (game.reviewMessageDisplayed) {
          generateReviewCircle(ratingContainer, 120, averageScore, true);
        } else {
          generateReviewCircle(ratingContainer, 120, null, true);
        }

        if (game.id == GameManager.company.getBestSeller().id) {
          badgeContainer.append('<img src="' + MOD_DIR + 'Img/Badges/best-seller.png"></img>');
        }
        if (averageScore >= 9 && game.topSalesRank == 1) {
          badgeContainer.append('<img src="' + MOD_DIR + 'Img/Badges/game-of-the-year.png"></img>');
        }

        if (game.flags.pirated) {
          let piracyRate = "?";
          if (game.flags.postMortemCompleted) {
            piracyRate = Math.floor(game.flags.piracyRate) + "%";
          }
          requirementsContainer.append(buildRequirementRow("Piracy Rate".localize(), piracyRate));
        }

        requirementsContainer.append(
          buildRequirementRow("Game Size".localize(), General.getGameSizeLabel(game.gameSize))
        );
        requirementsContainer.append(
          buildRequirementRow(
            "Units Sold".localize(),
            game.unitsSold != null ? UI.getLongNumberString(game.unitsSold) : "0"
          )
        );
        requirementsContainer.append(
          buildRequirementRow(
            "Costs".localize(),
            '<div class="red">' + UI.getShortNumberString(game.costs) + "</div>"
          )
        );
        requirementsContainer.append(
          buildRequirementRow(
            "Revenue".localize(),
            '<div class="green">' + UI.getShortNumberString(revenue) + "</div>"
          )
        );
        requirementsContainer.append(
          buildRequirementRow(
            "Profit".localize(),
            '<div class="' + profitClass + '">' + UI.getShortNumberString(profit) + "</div>"
          )
        );
        requirementsContainer.append(
          buildRequirementRow("Released".localize(), tagMod.dateToString(game.releaseWeek))
        );
        requirementsContainer.append(
          buildRequirementRow(
            "Fans".localize(),
            UI.getLongNumberString(Math.max(0, Math.round(game.fansChanged)))
          )
        );

        if (game.topSalesRank > 0) {
          requirementsContainer.append(
            buildRequirementRow("Top Sales Rank".localize(), "#" + game.topSalesRank)
          );
        }

        if (game.targetAudience) {
          const audienceImage = MOD_DIR + "Img/Ratings/" + game.targetAudience + ".png";
          audienceContainer.append('<img class="tm-audience-rating" src="' + audienceImage + '" />');
        }

        for (platformIndex = 0; platformIndex < game.platforms.length; platformIndex++) {
          let platform = game.platforms[platformIndex];
          let platformImage = Platforms.getPlatformImage(platform, GameManager.company.currentWeek);
          platformsContainer.append(
            '<div class="tm-platform"><div class="tm-platform-img"><img src="' +
              platformImage +
              '" /></div><div class="tm-platform-label">' +
              platform.name +
              "</div></div>"
          );
        }

        const infoPanel = modalContainer.find(".tm-game-info");
        const actionsPanel = modalContainer.find(".tm-game-info-actions");
        const enginePanel = infoPanel.find(".tm-game-info-engine");
        const featuresPanel = infoPanel.find(".tm-game-info-features");
        const stagesPanel = infoPanel.find(".tm-game-info-dev-stages");
        const postMortemPanel = infoPanel.find(".tm-game-info-post-mortem");

        if (game.canDoPostMortem()) {
          actionsPanel.show();
          const hasAvailableStaff = GameManager.company.staff.find(tagMod.staffAvailableToWork) != null;
          actionsPanel.html(
            '<div class="btn-generate-report btn-tm-action btn-tm-action-primary" data-id="' +
              game.id +
              '">{0}</div>'.format("Generate Report".localize())
          );
          if (!hasAvailableStaff) {
            actionsPanel.find(".btn-generate-report").addClass("disabledButton");
          }
        } else {
          actionsPanel.hide();
        }

        if (game.engine) {
          enginePanel.html(
            '<div class="tm-engine"><div class="tm-engine-name"></div><div class="tm-engine-details"><div class="tm-engine-current"></div><div class="tm-engine-cost red"></div></div></div>'
          );

          const engineName = enginePanel.find(".tm-engine-name");
          const engineStatus = enginePanel.find(".tm-engine-current");
          const engineCost = enginePanel.find(".tm-engine-cost");
          const latestEngine = GameManager.company.engines.last();

          engineName.text(game.engine.name);
          if (game.engine.id == latestEngine.id) {
            engineStatus.addClass("green").text("Current Engine".localize());
          } else {
            engineStatus.addClass("red").text("Old Engine".localize());
          }
          engineCost.text(UI.getShortNumberString(game.engine.costs));
        } else {
          enginePanel.text("No Engine".localize());
        }

        featuresPanel.empty();
        const sortedFeatures = game.features.slice();
        sortedFeatures.sort((leftFeature, rightFeature) => {
          return getFeatureCategoryOrder(leftFeature) < getFeatureCategoryOrder(rightFeature) ? -1 : 1;
        });

        for (platformIndex = 0; platformIndex < sortedFeatures.length; platformIndex++) {
          let feature = sortedFeatures[platformIndex];
          featuresPanel.append(
            '<div class="tm-feature tm-icon-sm ' +
              tagMod.getIconClassFromCategory(feature.categoryDisplayName) +
              '">' +
              feature.name +
              "</div>"
          );
        }

        stagesPanel.empty();
        appendDevelopmentStage(stagesPanel, 1, ["Engine", "Gameplay", "Story/Quests"]);
        appendDevelopmentStage(stagesPanel, 2, ["Dialogs", "Level Design", "AI"]);
        appendDevelopmentStage(stagesPanel, 3, ["World Design", "Graphic", "Sound"]);

        if (game.flags.postMortemCompleted) {
          if (game.flags.tmPostMortem == null) {
            UI.showPostMortemComplete({ text: game.id });
            GameManager.company.notifications.pop();
          }
          postMortemPanel.html(
            game.flags.tmPostMortem
              .replace(/\[pause:500\]/g, "")
              .replace(/{n}/g, "<br><br>")
              .replace(/\n/g, "<br>")
          );
        } else if (game.canDoPostMortem()) {
          postMortemPanel.text("Need to generate a report first.".localize());
        } else {
          postMortemPanel.text("Time has elapsed to generate a report.".localize());
        }

        detailPanel.append('<div class="gameId" style="display:none">' + game.id + "</div>");
        return detailPanel;

        function appendDevelopmentStage(stageContainer, stageNumber, componentIds) {
          const stagePanel = $(
            '<div class="tm-dev-stage"><div class="tm-dev-stage-name"></div><div class="tm-dev-stage-comps"></div></div>'
          );
          const stageTitle = stagePanel.find(".tm-dev-stage-name");
          const componentsContainer = stagePanel.find(".tm-dev-stage-comps");
          stageTitle.text("{0} {1}".format("Stage".localize(), stageNumber));

          for (let componentIndex = 0; componentIndex < componentIds.length; componentIndex++) {
            let componentId = componentIds[componentIndex];
            let componentPanel = $(
              '<div class="tm-comp"><div class="tm-comp-rating"></div><div class="tm-comp-label"></div></div>'
            );
            let ratingElement = componentPanel.find(".tm-comp-rating");
            componentPanel.find(".tm-comp-label").text(componentId.localize());

            let gradientColors = null;
            switch (componentIndex) {
              case 0:
                gradientColors = ["#f64646", "#951a74"];
                break;
              case 1:
                gradientColors = ["#b6cb6b", "#16a085"];
                break;
              case 2:
                gradientColors = ["#29d6dd", "#1e79ae"];
                break;
            }

            let completionPercent = 0;
            if (
              game.flags.tmSliderPercentages != null &&
              game.flags.tmSliderPercentages["stage" + stageNumber] != null
            ) {
              completionPercent = game.flags.tmSliderPercentages["stage" + stageNumber][componentIndex];
            } else {
              let featureLogEntry = game.featureLog.filter((entry) => {
                return entry.missionType === "mission" && entry.id == componentId;
              })[0];
              completionPercent =
                100 *
                (featureLogEntry.duration /
                  General.getGameSizeDurationFactor(game.gameSize) /
                  General.getMultiPlatformDurationFactor(game) /
                  (3 * Missions.BASE_DURATION));
            }

            generateReviewCircle(ratingElement, 60, completionPercent, true, gradientColors, 100);
            componentsContainer.append(componentPanel);
          }

          stageContainer.append(stagePanel);
        }
      },
      function (game, listIndex) {
        const listItem = $(
          '<div class="btn-tm-action btn-tm-action-light btn-tm-list-select' +
            (listIndex == 0 ? " selected" : "") +
            ' tm-game-item"><div class="tm-game-item-rating"></div><div class="tm-game-item-title-wrapper"><div class="tm-game-item-title"></div><div class="tm-game-item-subtitle"></div></div><div class="tm-game-item-extra"><div class="tm-game-item-revenue green"></div><div class="tm-game-item-cost red"></div></div></div>'
        );

        const ratingElement = listItem.find(".tm-game-item-rating");
        const titleElement = listItem.find(".tm-game-item-title");
        const subtitleElement = listItem.find(".tm-game-item-subtitle");
        const revenueElement = listItem.find(".tm-game-item-revenue");
        const costElement = listItem.find(".tm-game-item-cost");

        if (game.reviewMessageDisplayed) {
          generateReviewCircle(ratingElement, 50, tagMod.getAverageGameScore(game), true);
        } else {
          generateReviewCircle(ratingElement, 50, null, true);
        }

        titleElement.text(game.title);
        subtitleElement.text(tagMod.getGameTopicGenreString(game));

        let listRevenue = game.revenue;
        if (listRevenue == null || isNaN(listRevenue)) {
          listRevenue = 0;
        }

        revenueElement.text(UI.getShortNumberString(listRevenue));
        costElement.text(UI.getShortNumberString(game.costs));
        return listItem;
      }
    );
  });

  function buildRequirementRow(label, value) {
    return $(
      '<div class="tm-contract-requirement-item"><div class="tm-contract-requirement-item-label">' +
        label +
        ':</div><div class="tm-contract-requirement-item-value">' +
        value +
        "</div></div>"
    );
  }

  function getFeatureCategoryOrder(feature) {
    switch (feature.categoryDisplayName) {
      case "Engine".localize():
        return 0;
      case "Gameplay".localize():
        return 1;
      case "Story/Quests".localize():
        return 2;
      case "Dialogues".localize():
        return 3;
      case "Level Design".localize():
        return 4;
      case "A.I.".localize():
        return 5;
      case "World Design".localize():
        return 6;
      case "Graphic".localize():
        return 7;
      case "Sound".localize():
        return 8;
    }
    return 9;
  }
}
