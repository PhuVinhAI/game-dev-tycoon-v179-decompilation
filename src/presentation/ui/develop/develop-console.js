/**
 * Menu phát triển console tự chế (2 màn hình trượt):
 * màn 1: tên console + chọn kiểu dáng (slider ảnh CustomPlatformXVY, mỗi kiểu
 * dùng một lần — hết thì reset cờ consoleNUsed); màn 2: chọn linh kiện
 * (nhóm Graphic là radio group) + slider ngân sách QA.
 * Chi phí = 10M + 100x giá engine part + chi phí QA (đa thức bậc 5 theo slider).
 * Bấm OK đủ tiền → GameManager.startProject({id: "custom console", ...}).
 */
(function() {
  var selectedFeatures;
  UI.showDevelopConsoleMenu = function(notification, onClosed) {
    $(".selectionOverlayContainer").hide();
    var dialog = $("#createConsoleMenu");
    dialog.find(".consoleName")[0].value = "Console Name".localize();
    var modalOptions = { disableCheckForNotifications: !0, close: !0, onClose: function() { persistSelection();
        GameManager.removeFromActiveNotifications(notification);
        GameManager.resume(!0);
        onClosed && onClosed() } };
    dialog.find(".dialogNextButton").clickExcl(function() { $("#createConsoleMenu").find(".dialogNextButton").effect("shake", { times: 2, distance: 5 }, 50) });
    dialog.find(".dialogBackButton").clickExcl(function() {
      Sound.click();
      persistSelection();
      $("#createConsoleMenu").find(".dialogScreen1").transition({ "margin-left": 0 });
      $("#createConsoleMenu").find(".dialogScreen2").transition({ "margin-left": "100%" })
    });
    var qaSliderContainer = dialog.find(".consoleQASlider");
    qaSliderContainer.empty();
    var budgetSlider = $('<div class="budgetSlider"></div>').slider({ orientation: "horizontal", range: "min", min: 0, max: 100, value: 0, animate: "fast", slide: function(event, ui) { var sliderElement = $(ui.handle).closest(".budgetSlider"); if (!sliderElement.hasClass("budgetSlider")) throw "couldn't find target slider";
        sliderElement.slider("value", ui.value);
        updateCostLabel() } });
    qaSliderContainer.append(budgetSlider);
    var sliderContainer = dialog.find(".consoleSliderContainer");
    sliderContainer.empty();
    var variationSlider = $('<div class="consoleVariationContainer royalSlider rsDefaultInv"></div>');
    sliderContainer.append(variationSlider);
    for (var consoleVersion = GameManager.company.licencedPlatforms.count(function(platform) { return platform.isCustom }) + 1, variationImages = getAvailableVariationImages(), i = 0; i < variationImages.length; i++) { var slide = $("<div><img src='images/platforms/superb/{0}' style='width:200px;'/><div class='sliderTabCaption rsTmb'>".format(variationImages[i]) + PlatformShim.toStaticHtml("Variation {0}".localize().format(i + 1)) + "</div></div>");
      variationSlider.append(slide) } PlatformShim.ISWIN8 && variationSlider.gdSlider();
    modalOptions.onOpen = function() { PlatformShim.ISWIN8 || variationSlider.gdSlider();
      UI.maxFont(dialog.find("bolder", ".dialogScreen1Title"), 34);
      UI.maxFont(dialog.find("bolder", ".dialogScreen2Title"), 34);
      UI.maxFont(dialog.find(void 0, ".windowMainActionButton"), 34);
      setupNextButton();
      updateCostLabel() };
    var okButton = dialog.find(".okButton");
    okButton.clickExcl(function() {
      var totalCost = updateCostLabel();
      Sound.click();
      if (totalCost > GameManager.company.cash) okButton.parent().effect("shake", { times: 2, distance: 5 }, 50), $(".simplemodal-data").find(".windowCostLabel").effect("pulsate", { times: 2 });
      else {
        okButton.off("click");
        var consoleName = dialog.find(".consoleName")[0].value,
          iconSrc = dialog.find(".rsActiveSlide img").attr("src"),
          avgTechLevel = selectedFeatures.filter(function(feature) { return void 0 != feature.techLevel }).average(function(feature) { return feature.techLevel }),
          pointsCost = Math.floor(500 * avgTechLevel),
          qualityFactor = dialog.find(".budgetSlider").slider("value") / 100,
          // variation lấy từ ký tự thứ 38 trong đường dẫn ảnh (quirk gốc)
          project = { id: "custom console", pointsCost: pointsCost, name: consoleName, iconUri: iconSrc, targetZone: 0, techLevel: avgTechLevel, version: consoleVersion, variation: parseInt(iconSrc.slice(38, 39)), qF: qualityFactor, features: selectedFeatures.map(function(feature) { return feature.id }) };
        GameManager.company.adjustCash(-totalCost, "{0} costs".localize().format(consoleName));
        GameManager.startProject(project);
        UI.closeModal()
      }
    });
    UI.showModalContent("#createConsoleMenu",
      modalOptions)
  };
  // Danh sách ảnh kiểu dáng chưa dùng (mỗi console 2-3 variation, tối đa 6 ảnh);
  // dùng hết toàn bộ → reset cờ consoleNUsed rồi đệ quy lấy lại từ đầu
  var getAvailableVariationImages = function() { for (var images = [], i = 1; 5 > i && (GameManager.company.flags["console" + i + "Used"] || (images = 4 === i ? images.concat(["CustomPlatform" + i + "V1.png", "CustomPlatform" + i + "V2.png"]) : images.concat(["CustomPlatform" + i + "V1.png", "CustomPlatform" + i + "V2.png", "CustomPlatform" + i + "V3.png"]), 6 !== images.length)); i++); if (0 === images.length) { for (i = 1; 5 > i; i++) GameManager.company.flags["console" + i + "Used"] = void 0; return getAvailableVariationImages() } return images },
    // Nút Next màn 1: dựng danh sách linh kiện rồi trượt sang màn 2
    setupNextButton = function() {
      var nextButton = $(".simplemodal-data").find(".dialogNextButton");
      nextButton.clickExcl(function() {
        Sound.click();
        PlatformShim.execUnsafeLocalFunction(function() {
          renderFeatureSelection();
          updateCostLabel()
        });
        $("#createConsoleMenu").find(".dialogScreen1").transition({ "margin-left": "-200%" });
        $("#createConsoleMenu").find(".dialogScreen2").transition({ "margin-left": 0 })
      });
      nextButton.removeClass("baseButton").addClass("selectorButton").addClass("orangeButton")
    },
    // Danh sách linh kiện console: nhóm Graphic xếp đầu và là radio group
    renderFeatureSelection = function() {
      var container = $(".simplemodal-data").find(".featureSelectionContainer"),
        features = General.getAvailableFeaturesForConsole().groupBy(function(feature) { return feature.category }),
        graphicFeatures = features.filter(function(feature) { return "Graphic" === feature.category }),
        features = graphicFeatures.concat(features.except(graphicFeatures));
      container.empty();
      selectedFeatures = [];
      for (var currentCategory = null, radioGroups = [], toggleFeature = function(element, feature) { if (element.hasClass("selectedFeature")) { if ("graphic-type" === feature.group) return;
            element.removeClass("selectedFeature");
            selectedFeatures.remove(feature) } else { if (feature.group) { var selector = ".radioButton" + radioGroups.indexOf(feature.group);
              container.find(selector).removeClass("selectedFeature"); for (var sameGroupSelected = selectedFeatures.filter(function(selected) { return selected.group === feature.group }), j = 0; j < sameGroupSelected.length; j++) selectedFeatures.remove(sameGroupSelected[j]) } element.addClass("selectedFeature");
            selectedFeatures.push(feature);
            UI._updateGameDefinitionCost() } updateCostLabel() }, i = 0; i < features.length; i++) {
        var feature = features[i];
        feature.category != currentCategory && (container.append($('<div class="featureSelectionCategoryHeading">{0}</div>'.format(feature.categoryDisplayName ?
          feature.categoryDisplayName : feature.category))), currentCategory = feature.category);
        var element = UI.generateFeatureElement(feature);
        element.find(".featureContent").text("{0} ({1})".format(feature.name, UI.getShortNumberString(100 * Research.getEngineCost(feature))));
        if (feature.group) {-1 == radioGroups.indexOf(feature.group) && radioGroups.push(feature.group); var radioClass = "radioButton" + radioGroups.indexOf(feature.group);
          element.addClass(radioClass) }(function(featureElement, consoleFeature) { featureElement.clickExcl(function() { toggleFeature(featureElement, consoleFeature) }) })(element, feature);
        container.append(element);
        // Tự chọn lại lựa chọn cũ; chưa có gì thì chọn feature Graphic đầu tiên
        GameManager.uiSettings.selectedConsoleFeatures && -1 != GameManager.uiSettings.selectedConsoleFeatures.indexOf(feature.id) ? toggleFeature(element, feature) : selectedFeatures.some(function(selected) {
          return "Graphic" ===
            selected.category
        }) || toggleFeature(element, feature)
      }
      UI.createDraggable(container);
      updateCostLabel()
    },
    getFeaturesCost = function() { return selectedFeatures && 0 != selectedFeatures.length ? selectedFeatures.sum(function(feature) { return 100 * Research.getEngineCost(feature) }) : 0 },
    // Tổng chi phí = 10M + linh kiện + QA; QA = floor(1 + 19·P(t))·1M với
    // P(t) = −0.5t⁵ + 3t⁴ − 3.5t³ + 2t² (t = giá trị slider 0-1)
    updateCostLabel = function() { var modal = $(".simplemodal-data"),
        totalCost;
      totalCost = 1E7 + getFeaturesCost(); var qaCost, qaFraction = modal.find(".budgetSlider").slider("value") / 100;
      qaCost = (qaFraction /= 1) * qaFraction;
      qaFraction *= qaCost;
      qaCost = Math.floor(1 + 19 * (0 + 1 * (-0.5 * qaFraction * qaCost + 3 * qaCost * qaCost + -3.5 * qaFraction + 2 * qaCost)));
      qaCost *= 1E6;
      totalCost += qaCost;
      var label = modal.find(".windowCostLabel");
      UI.maxFont(void 0, label, 20, "Cost: {0}".localize().format(UI.getShortNumberString(totalCost))); return totalCost },
    persistSelection = function() {
      selectedFeatures && (GameManager.uiSettings.selectedConsoleFeatures =
        selectedFeatures.map(function(feature) { return feature.id }))
    };
  UI.createConsoleClick = function() { Sound.click() }
})();
