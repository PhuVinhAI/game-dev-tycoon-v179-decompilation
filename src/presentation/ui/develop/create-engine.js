/**
 * Menu tạo engine tự chế: liệt kê engine part đã nghiên cứu (nhóm theo
 * category), chọn part → cập nhật tổng chi phí, thiếu tiền thì khóa nút.
 * Lựa chọn được nhớ lại qua GameManager.uiSettings.selectedEngineParts.
 * Bấm tạo → GameManager.createEngine(tên, các part đã chọn).
 */

import { UI } from "../init.js";
import { GameManager } from "../../../core/game-manager.js";
import { General } from "../../../domain/simulation/general.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  let persistSelection, setCreateButtonEnabled, updateCostDisplay, selectedParts, renderPartsList;

  UI.showCreateEngineMenu = function (notification, onClosed) {
    UI.selectedEngineParts = [];
    const dialog = $("#createEngineMenu");
    dialog.find(".selectionOverlayContainer").hide();
    renderPartsList();
    $(".engineTitleInput")[0].value = "Game Engine #{0}"
      .localize("{0} is number")
      .format(GameManager.company.engines.length + 1);
    UI.showModalContent("#createEngineMenu", {
      disableCheckForNotifications: true,
      close: true,
      onOpen: function () {
        updateCostDisplay();
        UI.maxFont("bolder", dialog.find(".windowTitle"), 34);
      },
      onClose: function () {
        GameManager.removeFromActiveNotifications(notification);
        GameManager.resume(true);
        onClosed && onClosed();
      },
    });
  };
  // Lưu danh sách id part đã chọn vào uiSettings (để lần sau mở lại tự tick)
  ((persistSelection = function () {
    GameManager.uiSettings.selectedEngineParts = selectedParts.map((part) => {
      return part.id;
    });
  }),
    // Bật/tắt nút "Create" (orange = bấm được, disabled = khóa)
    (setCreateButtonEnabled = function (enabled) {
      const button = $(".simplemodal-data").find("#createEngineButton");
      enabled
        ? button.hasClass("orangeButton") ||
          (button.removeClass("disabledButton").addClass("orangeButton"),
          button.clickExcl(function () {
            UI.createEngineClick();
          }))
        : button.hasClass("disabledButton") ||
          button.removeClass("orangeButton").addClass("disabledButton").unbind("click");
    }),
    // Tính tổng chi phí các part đã chọn; vượt tiền hiện đỏ + khóa nút
    (updateCostDisplay = function () {
      const totalCost = selectedParts.sum(function (part) {
          return runtimeGlobals.Research.getEngineCost(part);
        }),
        costElement = $(".simplemodal-data").find(".engineCost");
      costElement.text("Cost: {0}".localize().format(UI.getShortNumberString(totalCost)));
      totalCost > GameManager.company.cash
        ? (costElement.addClass("red"), setCreateButtonEnabled(false))
        : (costElement.removeClass("red"), setCreateButtonEnabled(0 < selectedParts.length));
    }),
    (selectedParts = []),
    // Render danh sách part theo category, gắn toggle chọn/bỏ chọn từng part
    (renderPartsList = function () {
      let toggleSelection, i;

      const container = $(".enginePartsContainer"),
        partsByCategory = General.getAvailableEngineParts(GameManager.company).groupBy(function (part) {
          return part.category;
        });
      container.empty();
      let currentCategory = null;
      selectedParts = [];
      for (
        toggleSelection = function (element, part) {
          element.hasClass("selectedFeature")
            ? (element.removeClass("selectedFeature"), selectedParts.remove(part))
            : ($(".simplemodal-data").find(".enginePartsContainer"),
              element.addClass("selectedFeature"),
              selectedParts.push(part));
        },
          i = 0;
        i < partsByCategory.length;
        i++
      ) {
        let part = partsByCategory[i];
        part.category != currentCategory &&
          (container.append(
            $('<div class="featureSelectionCategoryHeading">{0}</div>'.format(part.categoryDisplayName))
          ),
          (currentCategory = part.category));
        let partElement = UI.generateFeatureElement(part);
        partElement
          .find(".featureContent")
          .text(
            "{0} ({1})".format(
              part.name,
              UI.getShortNumberString(runtimeGlobals.Research.getEngineCost(part))
            )
          );
        partElement.addClass("radioButton");
        (function (element, selectedPart) {
          element.clickExcl(function () {
            toggleSelection(element, selectedPart);
            updateCostDisplay();
          });
        })(partElement, part);
        // Tự tick lại các part đã chọn ở lần tạo engine trước
        GameManager.uiSettings.selectedEngineParts &&
          -1 != GameManager.uiSettings.selectedEngineParts.indexOf(part.id) &&
          toggleSelection(partElement, part);
        container.append(partElement);
      }
      UI.createDraggable(container);
    }));
  UI.createEngineClick = function () {
    UI.selectedEngineParts = selectedParts;
    persistSelection();
    if (0 !== UI.selectedEngineParts.length) {
      const totalCost = UI.selectedEngineParts.sum(function (part) {
        return runtimeGlobals.Research.getEngineCost(part);
      });
      if (!(GameManager.company.cash < totalCost)) {
        const engineName = $(".simplemodal-data").find(".engineTitleInput")[0].value;
        UI.closeModal(function () {
          GameManager.createEngine(engineName, UI.selectedEngineParts);
        });
      }
    }
  };
})();
