/**
 * Panel điểm cao (high score) + điều phối đóng panel dùng chung:
 * - UI.toggleHighScorePanel: trượt panel ra/vào, pause game khi mở.
 * - UI.closePanels / UI.isPanelOpen: dùng chung với panel achievements.
 * Khi panel mở, UI.overrideClick chặn mọi click bên ngoài để đóng panel trước.
 */

import { UI } from "../init.js";
import { DataStore } from "../../../persistence/data-store.js";
import { GameManager } from "../../../core/game-manager.js";

(function () {
  UI.closePanels = function () {
    UI._isHighScorePanelVisible && UI.toggleHighScorePanel();
    UI._isAchievementsPanelVisible && UI.toggleAchievementPanel();
  };
  UI.isPanelOpen = function () {
    return UI._isHighScorePanelVisible || UI._isAchievementsPanelVisible;
  };
  UI._isHighScorePanelVisible = false;
  // Handler gắn vào UI.overrideClick: panel đang mở thì click ngoài = đóng panel
  const closeOnOutsideClick = function (clickEvent) {
      if (UI.isPanelOpen()) return (UI.closePanels(), false);
    },
    // Đổ danh sách điểm cao (sắp xếp giảm dần) vào panel
    renderHighScores = function (panel) {
      let scores;

      const container = panel.find(".highScoreContainer");
      container.empty();
      ((scores = DataStore.getHighScoreList()),
        (scores = scores.slice().sort((entryA, entryB) => {
          return entryB.score - entryA.score;
        })));
      if (0 == scores.length)
        container.append(
          $(
            "<p>" +
              "No scores yet. Once you finish a game your high score will be listed here.".localize() +
              "</p>"
          )
        );
      else {
        for (
          let itemTemplate = $(
              '<div class="highScoreItem"><div class="highScoreItemNname"></div><div class="score"></div></div>'
            ),
            index = 0;
          index < scores.length;
          index++
        ) {
          let scoreEntry = scores[index],
            item = itemTemplate.clone();
          item.find(".highScoreItemNname").text(scoreEntry.name);
          item.find(".score").text(UI.getLongNumberString(scoreEntry.score));
          container.append(item);
        }
        UI.createDraggable(container);
      }
    };
  UI.toggleHighScorePanel = function () {
    UI._isAchievementsPanelVisible && UI.toggleAchievementPanel();
    const panel = $("#highScorePanel");
    panel.hasClass("hidden")
      ? (renderHighScores(panel),
        panel.show().removeClass("hidden").addClass("show"),
        $("#gameContainerWrapper").focus(),
        panel.delay(400).queue(function () {
          UI.overrideClick = closeOnOutsideClick;
          GameManager.pause(true, true);
          $(this).dequeue();
        }),
        (UI._isHighScorePanelVisible = true))
      : (panel.removeClass("show").addClass("hidden"),
        (UI.overrideClick = null),
        (UI._isHighScorePanelVisible = false),
        GameManager.resume(true, true),
        panel.delay(400).queue(function () {
          $(this).hide();
          $(this).dequeue();
        }));
  };
})();
