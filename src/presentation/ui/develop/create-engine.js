/**
 * Menu tạo engine tự chế: liệt kê engine part đã nghiên cứu (nhóm theo
 * category), chọn part → cập nhật tổng chi phí, thiếu tiền thì khóa nút.
 * Lựa chọn được nhớ lại qua GameManager.uiSettings.selectedEngineParts.
 * Bấm tạo → GameManager.createEngine(tên, các part đã chọn).
 */
(function() {
  UI.showCreateEngineMenu = function(notification, onClosed) {
    UI.selectedEngineParts = [];
    var dialog = $("#createEngineMenu");
    dialog.find(".selectionOverlayContainer").hide();
    renderPartsList();
    $(".engineTitleInput")[0].value = "Game Engine #{0}".localize("{0} is number").format(GameManager.company.engines.length + 1);
    UI.showModalContent("#createEngineMenu", {
      disableCheckForNotifications: !0,
      close: !0,
      onOpen: function() { updateCostDisplay();
        UI.maxFont("bolder", dialog.find(".windowTitle"), 34) },
      onClose: function() {
        GameManager.removeFromActiveNotifications(notification);
        GameManager.resume(!0);
        onClosed && onClosed()
      }
    })
  };
  // Lưu danh sách id part đã chọn vào uiSettings (để lần sau mở lại tự tick)
  var persistSelection = function() { GameManager.uiSettings.selectedEngineParts = selectedParts.map(function(part) { return part.id }) },
    // Bật/tắt nút "Create" (orange = bấm được, disabled = khóa)
    setCreateButtonEnabled = function(enabled) { var button = $(".simplemodal-data").find("#createEngineButton");
      enabled ? button.hasClass("orangeButton") || (button.removeClass("disabledButton").addClass("orangeButton"), button.clickExcl(function() { UI.createEngineClick() })) : button.hasClass("disabledButton") || button.removeClass("orangeButton").addClass("disabledButton").unbind("click") },
    // Tính tổng chi phí các part đã chọn; vượt tiền hiện đỏ + khóa nút
    updateCostDisplay = function() {
      var totalCost = selectedParts.sum(function(part) { return Research.getEngineCost(part) }),
        costElement = $(".simplemodal-data").find(".engineCost");
      costElement.text("Cost: {0}".localize().format(UI.getShortNumberString(totalCost)));
      totalCost > GameManager.company.cash ? (costElement.addClass("red"), setCreateButtonEnabled(!1)) : (costElement.removeClass("red"), setCreateButtonEnabled(0 < selectedParts.length))
    },
    selectedParts = [],
    // Render danh sách part theo category, gắn toggle chọn/bỏ chọn từng part
    renderPartsList = function() {
      var container = $(".enginePartsContainer"),
        partsByCategory = General.getAvailableEngineParts(GameManager.company).groupBy(function(part) { return part.category });
      container.empty();
      var currentCategory = null;
      selectedParts = [];
      for (var toggleSelection = function(element, part) {
          element.hasClass("selectedFeature") ? (element.removeClass("selectedFeature"), selectedParts.remove(part)) : ($(".simplemodal-data").find(".enginePartsContainer"), element.addClass("selectedFeature"),
            selectedParts.push(part))
        }, i = 0; i < partsByCategory.length; i++) {
        var part = partsByCategory[i];
        part.category != currentCategory && (container.append($('<div class="featureSelectionCategoryHeading">{0}</div>'.format(part.categoryDisplayName))), currentCategory = part.category);
        var partElement = UI.generateFeatureElement(part);
        partElement.find(".featureContent").text("{0} ({1})".format(part.name, UI.getShortNumberString(Research.getEngineCost(part))));
        partElement.addClass("radioButton");
        (function(element, selectedPart) { element.clickExcl(function() { toggleSelection(element, selectedPart);
            updateCostDisplay() }) })(partElement, part);
        // Tự tick lại các part đã chọn ở lần tạo engine trước
        GameManager.uiSettings.selectedEngineParts && -1 != GameManager.uiSettings.selectedEngineParts.indexOf(part.id) &&
          toggleSelection(partElement, part);
        container.append(partElement)
      }
      UI.createDraggable(container)
    };
  UI.createEngineClick = function() { UI.selectedEngineParts = selectedParts;
    persistSelection(); if (0 !== UI.selectedEngineParts.length) { var totalCost = UI.selectedEngineParts.sum(function(part) { return Research.getEngineCost(part) }); if (!(GameManager.company.cash < totalCost)) { var engineName = $(".simplemodal-data").find(".engineTitleInput")[0].value;
        UI.closeModal(function() { GameManager.createEngine(engineName, UI.selectedEngineParts) }) } } }
})();
