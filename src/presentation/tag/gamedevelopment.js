import { MOD_DIR, tagMod } from "./state.js";

export function installGameDevelopment() {
  let baseUpdateFeatureFocusPreview = null;
  let pendingWorkloadGradients = [];
  const stageFourGlyphs = ["performance", "quality", "accessibility"];

  tagMod.patch(UI, "showFeatureList", function (notification, onClosed) {
    const modalContainer = $("#simplemodal-container");
    if (modalContainer.hasClass("smallScreenPopup")) {
      tagMod.moveModal(modalContainer, 5, 0);
    }

    const currentGame = GameManager.company.currentGame;
    const featureTemplate = $("#selectFeatureMenu #selectFeatureMenuTemplate");

    $("#selectFeatureMenuTemplate .featureWindowTitle").remove();
    $("#selectFeatureMenuTemplate .gameName").remove();
    $("#selectFeatureMenuTemplate .topicGenre").remove();

    const currentStage = GameManager.getCurrentDevStage();
    featureTemplate.toggleClass("tagStageFour", currentStage === 4);
    const stageCount = Math.ceil(
      General.getMainMissionCountForGame(currentGame) / Missions.Stage1Missions.length
    );
    const stageTabs = $('<div class="tagDevScreenStageContainer"></div>');
    for (let stage = 1; stage <= stageCount; stage++) {
      let tab = $('<div class="tagDevScreenStage"></div>');
      tab
        .attr("id", "tagDevScreenStage" + stage)
        .text("Stage {0}".localize("tag development stage tab").format(stage));
      if (stage === currentStage) tab.addClass("tagDevScreenCurrentStage").attr("aria-current", "step");
      stageTabs.append(tab);
    }
    featureTemplate.prepend("<hr>").prepend(stageTabs);

    featureTemplate.prepend("<hr>");
    featureTemplate.prepend('<div class="tagDevScreenInfo"></div>');

    const infoPanel = featureTemplate.find(".tagDevScreenInfo");
    if (currentGame.secondGenre) {
      infoPanel.prepend(
        '<div class="tagDevScreenTopicGenre tagGenLightText">' +
          currentGame.topic.name +
          "/" +
          currentGame.genre.name +
          "-" +
          currentGame.secondGenre.name +
          "</div>"
      );
    } else {
      infoPanel.prepend(
        '<div class="tagDevScreenTopicGenre tagGenLightText">' +
          currentGame.topic.name +
          "/" +
          currentGame.genre.name +
          "</div>"
      );
    }
    infoPanel.prepend(
      '<div class="tagDevScreenGameName tagGenDarkText">' +
        "Development".localize() +
        ": <b>" +
        currentGame.title +
        "</b></div>"
    );

    featureTemplate.find(".focusSliderWrapper").each(function (index) {
      let levelSuffix = "{0} Lvl. {1}".localize("{0} feature name, {1} lvl number").format("a", "a");
      levelSuffix = levelSuffix.substr(1, levelSuffix.length - 3);
      const titleElement = $(this).find(".focusSliderTitle");
      titleElement.text(titleElement.text().substr(0, titleElement.text().indexOf(levelSuffix)));
      titleElement.insertAfter($(this).find(".focusSliderHint"));
      $('<div class="tagFocusSliderAmount"></div>').insertAfter($(this).find(".focusSliderHint"));
      if (currentStage === 4 && stageFourGlyphs[index]) {
        const mission = $('<div class="tagStageMission"></div>').prependTo(this);
        mission.append(
          $('<span class="tag-core-medallion" aria-hidden="true"></span>').addClass(
            "tag-glyph-" + stageFourGlyphs[index]
          )
        );
        mission.append(titleElement);
      }
    });
    if (currentStage === 4)
      featureTemplate.find(".okButton").addClass("tag-glyph-action tag-glyph-check");

    featureTemplate.find(".featureDurationPreview").html('<div class="tagFeatureFocusPercent"></div>');
    $("#selectFeatureMenu #selectFeatureMenuTemplate")
      .find(".featureSelectionPanel .cost")
      .html(
        '<div class="tagCostCost">{0}</div><div class="tagFeatureCost">{1}</div>'.format(
          "Cost: ".localize(),
          UI.getShortNumberString(UI._getGameFeatureCosts())
        )
      );

    $("#selectFeatureMenu")
      .find(".featureSelectionPanel")
      .find(".selectableGameFeatureItem")
      .click(function () {
        $("#selectFeatureMenu #selectFeatureMenuTemplate")
          .find(".featureSelectionPanel .cost")
          .html(
            '<div class="tagCostCost">{0}</div><div class="tagFeatureCost">{1}</div>'.format(
              "Cost: ".localize(),
              UI.getShortNumberString(UI._getGameFeatureCosts())
            )
          );
      });

    tagMod.convertSelectList($("#selectFeatureMenu .featureSelectionContainer"));
    $("#selectFeatureMenu")
      .find(".featureSelectionPanel")
      .find(".windowTitle")
      .html(
        '<img class="tagFatCheckmarkIcon" src="' +
          MOD_DIR +
          'Img/SVG/tag-fatCheckmark.svg"><span style="margin-left: 8px; ">{0}</span>'.format(
            "Features".localize()
          )
      );
    $("#selectFeatureMenu")
      .find(".featureStaffAsignPanel")
      .find(".windowTitle")
      .html(
        '<img class="tagFatCheckmarkIcon" src="' +
          MOD_DIR +
          'Img/SVG/tag-staffTrans.svg"><span style="margin-left: 8px; ">{0}</span>'.format(
            "Staff".localize()
          )
      );

    UI._updateFeatureFocusPreview();
    setTimeout(refreshStaffWorkloadGradients, 100);
  });

  baseUpdateFeatureFocusPreview = UI._updateFeatureFocusPreview;
  UI._updateFeatureFocusPreview = function () {
    baseUpdateFeatureFocusPreview();

    $("#selectFeatureMenu #selectFeatureMenuTemplate")
      .find(".focusSliderWrapper")
      .each(function () {
        const amountElement = $(this).find(".tagFocusSliderAmount");
        if ($(this).hasClass("feature1")) {
          amountElement.html(UI._getSelectedSliderValues()[0].toString() + "%");
        } else if ($(this).hasClass("feature2")) {
          amountElement.html(UI._getSelectedSliderValues()[1].toString() + "%");
        } else if ($(this).hasClass("feature3")) {
          amountElement.html(UI._getSelectedSliderValues()[2].toString() + "%");
        }
      });

    $("#selectFeatureMenu #selectFeatureMenuTemplate")
      .find(".featureDurationPreview")
      .each(function () {
        const percentElement = $(this).find(".tagFeatureFocusPercent");
        if ($(this).hasClass("featurePreview1")) {
          percentElement.html(
            Math.roundToDecimals(UI._getSelectedFeaturePercentages()[0], 1).toString() + "%"
          );
        } else if ($(this).hasClass("featurePreview2")) {
          percentElement.html(
            Math.roundToDecimals(UI._getSelectedFeaturePercentages()[1], 1).toString() + "%"
          );
        } else if ($(this).hasClass("featurePreview3")) {
          percentElement.html(
            Math.roundToDecimals(UI._getSelectedFeaturePercentages()[2], 1).toString() + "%"
          );
        }
      });

    refreshStaffWorkloadGradients();
  };

  const refreshStaffWorkloadGradients = function () {
    $("#selectFeatureMenu .staffListItem .workload").each(function () {
      const workloadElement = $(this);
      const overloadRatio = (
        (parseInt(workloadElement.siblings(".responsibility").text().replace("%", ""), 10) - 100) /
        50
      ).clamp(0, 1);
      pendingWorkloadGradients.push({
        $el: workloadElement,
        topColor: createjs.Graphics.getHSL(
          146 - 126 * overloadRatio,
          61 + 39 * overloadRatio,
          59 + -9 * overloadRatio
        ),
        bottomColor: createjs.Graphics.getHSL(
          168 - 175 * overloadRatio,
          76 + 16 * overloadRatio,
          36 + -2 * overloadRatio
        ),
      });
    });
  };

  GameManager.addTickListener(function () {
    if (pendingWorkloadGradients.length == 0) {
      return;
    }
    for (let index = 0; index < pendingWorkloadGradients.length; index++) {
      let gradient = pendingWorkloadGradients[index];
      gradient.$el.css(
        "background-image",
        "linear-gradient(to bottom, " + gradient.topColor + " 0%, " + gradient.bottomColor + " 100%)"
      );
    }
    pendingWorkloadGradients = [];
  }, false);

  tagMod.patch(UI, "_updateStaffListForFeatures", function () {
    const company = GameManager.company;
    const staffContainer = $(".simplemodal-data").find(".staffListContainer");
    const staffMembers = company.staff;

    for (let staffIndex = 0; staffIndex < staffMembers.length; staffIndex++) {
      let staffMember = staffMembers[staffIndex];
      let staffItem = tagMod.buildStaffItem(staffMember);
      let listItem = staffContainer.find(".staffListItem").slice(staffIndex, staffIndex + 1);

      listItem.removeClass("staffItemBorder");
      listItem.find(".specialization, .staffName, .pointsDisplayContainer, .workloadTrack").remove();
      listItem.append(staffItem);
      staffItem.find(".tm-staff-item-name").addClass("staffName");

      let barElement = staffItem.find(".tm-staff-item-bar");
      let responsibilityElement = listItem.find(".responsibility");
      let workloadElement = listItem.find(".workload");
      responsibilityElement.addClass("tm-staff-item-bar-inner");
      barElement
        .empty()
        .append(workloadElement)
        .append(
          $('<span class="tag-workload-label"></span>').text("Workload".localize("development staff"))
        )
        .append(responsibilityElement);
    }
  });

  $("body").on("drop", ".focusSliderWrapper", function () {
    refreshStaffWorkloadGradients();
  });

  tagMod.patch(UI, "featuresSelectedClick", function () {
    const stageNumber = GameManager.getCurrentDevStage();
    const sliderValues = UI.getDevStageSliderValues(GameManager.getCurrentDevStage());
    const currentGame = GameManager.company.currentGame;

    if (currentGame.flags.tmSliderPercentages == null) {
      currentGame.flags.tmSliderPercentages = {};
    }
    currentGame.flags.tmSliderPercentages["stage" + stageNumber] = sliderValues.slice();
  });
}
