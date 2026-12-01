/**
 * Game History — dialog lịch sử game (slider card chi tiết từng game):
 * topic/genre, platform, chi phí, doanh thu, lãi/lỗ, fan, hạng bán chạy, điểm.
 * Cũng dùng làm dialog "Select Game" khi chọn game cho sequel/expansion pack
 * /post-mortem (GameManager.flags.selectGameActive → trả id vào selectedGameId).
 */

import { UI } from "../init.js";
import { GameManager } from "../../../core/game-manager.js";
import { General } from "../../../domain/simulation/general.js";
import { Platforms } from "../../../domain/content/platforms.js";
import { Sound } from "../../../core/sound.js";
import { PlatformShim } from "../../../core/platform-shim.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  UI._gameDetailsColumn1FontSize = undefined;
  // Dựng card chi tiết một game (averageScore truyền sẵn để hiện điểm review)
  UI._getElementForGameDetail = function (game, averageScore) {
    let columns, columnTexts, i, font;

    const releaseDate = GameManager.company.getDate(game.releaseWeek),
      element = $("#gameDetailsTemplate").clone();
    element.removeAttr("id");
    element.find(".gameDetailsTitle").text(game.title);
    // Game bị crack: hiện icon cướp biển + tỉ lệ piracy (chỉ rõ số sau post-mortem)
    if (game.flags.pirated) {
      element.find(".gameDetailsPiracyImage").show();
      let piracyText = "?";
      game.flags.postMortemCompleted && (piracyText = Math.floor(game.flags.piracyRate) + "%");
      element.find(".gameDetailsPiracyRate").text(piracyText).show();
    }
    // Tính một lần cỡ chữ cột 1 sao cho mọi nhãn lọt 180px (cache vào UI._...)
    if (undefined == UI._gameDetailsColumn1FontSize) {
      for (
        columns = element.find(".gameDetailsColumn1"), columnTexts = [], i = 0;
        i < columns.length;
        i++
      )
        columns[i].innerText && columnTexts.push(columns[i].innerText);
      const fontFamily = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans";
      UI._gameDetailsColumn1FontSize = 15;
      for (
        font = "bolder {0}pt {1}".format(UI._gameDetailsColumn1FontSize, fontFamily), i = 0;
        i < columnTexts.length && 10 != UI._gameDetailsColumn1FontSize;
        i++
      )
        180 < 1.1 * new createjs.Text(columnTexts[i], font, "black").getMeasuredWidth() &&
          ((UI._gameDetailsColumn1FontSize -= 1),
          (font = "{0}pt {1}".format(UI._gameDetailsColumn1FontSize, fontFamily)),
          i--);
    }
    element.find(".gameDetailsColumn1").css({
      "font-size": UI._gameDetailsColumn1FontSize + "pt",
    });
    UI.IS_SEGOE_UI_INSTALLED ||
      (element.find(".gameDetailsColumn1").css({ "font-family": "Open Sans" }),
      element.find(".gameDetailsColumn2").css({ "font-size": "12pt", "font-family": "Open Sans" }));
    element.find(".gameId").text(game.id);
    game.secondGenre
      ? element
          .find(".gameDetailsTopicGenre")
          .text(game.topic.name + "/" + game.genre.name + "-" + game.secondGenre.name)
      : element.find(".gameDetailsTopicGenre").text(game.topic.name + "/" + game.genre.name);
    const platformNames = game.platforms
      .map((platform) => {
        return platform.name;
      })
      .join(", ");
    element.find(".gameDetailsPlatform").text(platformNames);
    -1 != GameManager.company.researchCompleted.indexOf(runtimeGlobals.Research.TargetAudience) &&
      element.find(".gameDetailsAudience").text(General.getAudienceLabel(game.targetAudience));
    element
      .find(".gameDetailsImage")
      .attr("src", Platforms.getPlatformImage(game.platforms[0], game.releaseWeek));
    element.find(".gameDetailsCosts").text(UI.getShortNumberString(game.costs));
    game.releaseWeek > GameManager.company.currentWeek
      ? element.find(".gameDetailsReleaseWeek").text("coming soon".localize())
      : element
          .find(".gameDetailsReleaseWeek")
          .text(
            "Y{0} M{1} W{2}"
              .localize("date display")
              .format(releaseDate.year, releaseDate.month, releaseDate.week)
          );
    // Có doanh thu → hiện số thật; chưa bán → "?" (expansion pack → "-")
    if (0 < game.revenue) {
      element.find(".gameDetailsAmountEarned").text(UI.getShortNumberString(game.revenue));
      const totalElement = element.find(".gameDetailsTotal"),
        profit = game.revenue - game.costs;
      0 > profit
        ? (element.find(".gameDetailsTotalLabel").text("Loss:".localize()),
          totalElement.addClass("red"))
        : totalElement.addClass("green");
      totalElement.text(UI.getShortNumberString(profit));
      element
        .find(".gameDetailsFansChange")
        .text(UI.getLongNumberString(Math.max(0, Math.round(game.fansChanged))));
      0 < game.topSalesRank
        ? element.find(".gameDetailsTopSalesRank").text(game.topSalesRank)
        : element.find(".gameDetailsTopSalesRank").text("100+");
      element.find(".gameDetailsUnitsSold").text(UI.getShortNumberString(game.unitsSold));
    } else {
      const placeholder = game.flags.isExtensionPack ? "-" : "?";
      element.find(".gameDetailsUnitsSold").text(placeholder);
      element.find(".gameDetailsAmountEarned").text(placeholder);
      element.find(".gameDetailsTotal").text(placeholder);
      element.find(".gameDetailsFansChange").text(placeholder);
      element.find(".gameDetailsTopSalesRank").text(placeholder);
      element.find(".gameDetailsAmountEarned").removeClass("green");
    }
    game.reviewMessageDisplayed
      ? (element.find(".gameAverageScoreOverview").text(averageScore),
        element.find(".gameDetailsAvgReview").text(averageScore))
      : (element.find(".gameAverageScoreOverview").text("?"),
        element.find(".gameDetailsAvgReview").text("?"));
    return element;
  };
  // onClosed: callback khi đóng; sequelMode: lọc game làm sequel/pack;
  // postMortemMode: lọc game còn làm post-mortem được
  UI.showGameHistory = function (onClosed, sequelMode, postMortemMode) {
    let games = sequelMode
      ? true === GameManager.flags.createPack
        ? GameManager.company.getPossibleGamesForPack()
        : GameManager.company.getPossibleGamesForSequel()
      : GameManager.company.gameLog;
    postMortemMode &&
      (games = GameManager.company.gameLog.filter((game) => {
        return game.canDoPostMortem();
      }));
    if (0 < games.length) {
      GameManager.pause(true);
      const dialog = $("#gameHistoryDialog"),
        content = dialog.find("#gameHistoryContent");
      content.empty();
      const slider = $('<div class="gameHistorySliderContainer royalSlider rsDefaultInv"></div>');
      content.append(slider);
      // Quirk gốc: sort trên bản copy rồi BỎ kết quả — không ảnh hưởng gì, giữ nguyên
      games.slice().sort((gameA, gameB) => {
        return gameA.releaseWeek > gameB.releaseWeek ? 1 : -1;
      });
      for (let i = games.length - 1; 0 <= i; i--) {
        let game = games[i];
        if (!game.flags.isExtensionPack || postMortemMode) {
          let avgScore = game.reviews.average(function (review) {
              return review.score;
            }),
            card = UI._getElementForGameDetail(game, avgScore);
          slider.append(card);
        }
      }
      const selectMode = GameManager.flags.selectGameActive;
      selectMode && (GameManager.flags.selectedGameId = null);
      const title = selectMode ? "Select Game".localize("heading") : "Game History".localize();
      dialog.find(".windowTitle").text(title);
      const buttonLabel = selectMode ? "Select".localize("button") : "OK".localize();
      dialog
        .find(".okButton")
        .text(buttonLabel)
        .clickExcl(function () {
          Sound.click();
          selectMode &&
            (GameManager.flags.selectedGameId = dialog.find(".rsActiveSlide").find(".gameId").text());
          $("#gameHistoryDialog").dialog("close");
          GameManager.resume(true);
        });
      PlatformShim.ISWIN8 && slider.gdSlider();
      dialog.dialog({
        draggable: false,
        width: 660,
        height: 650,
        modal: true,
        resizable: false,
        show: "fade",
        zIndex: 6e3,
        open: function () {
          UI.maxFont("bolder", dialog.find(".windowTitle"), 34);
          let closeButton = $(this).parents(".ui-dialog:first").find(".closeDialogButton");
          0 == closeButton.length &&
            ((closeButton = $(UI.closeButtonTemplate)),
            $(this).parents(".ui-dialog:first").append(closeButton));
          closeButton.zIndex = 4500;
          closeButton.clickExclOnce(function () {
            Sound.click();
            dialog.dialog("close");
          });
          $(this).siblings(".ui-dialog-titlebar").remove();
          $(this).parents(".ui-dialog:first").addClass("tallWindow");
          $(this).parents(".ui-dialog:first").addClass("windowBorder");
          $(this).parents(".ui-dialog:first").removeClass("ui-widget-content");
          PlatformShim.ISWIN8 || slider.gdSlider();
        },
        close: function () {
          $(this).dialog("destroy");
          this.style.cssText = "display:none;";
          onClosed && onClosed();
          GameManager.resume(true);
        },
      });
    } else onClosed && onClosed();
  };
})();
