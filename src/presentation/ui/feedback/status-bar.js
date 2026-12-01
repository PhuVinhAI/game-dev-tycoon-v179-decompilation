/**
 * Status bar (HUD trên cùng) — cập nhật tiền, ngày (Y/M/W), chấm tiến độ tuần,
 * số fan, nhãn trend hiện hành; kèm "cash log" (các dòng +/- tiền bay lên,
 * tween bằng CreateJS rồi tự xóa). resetStatusBar dọn tween khi load game.
 */

import { UI } from "../init.js";
import { GameManager } from "../../../core/game-manager.js";
import { Sound } from "../../../core/sound.js";

(function () {
  let trendContainer,
    cashLogTweens,
    speedIndicatorElement,
    renderCashLog,
    dateElement,
    weekProgressElement;

  UI.resetStatusBar = function () {
    for (let i = 0; i < cashLogTweens.length; i++)
      (createjs.Tween.removeTweens(cashLogTweens[i]._target), cashLogTweens[i]._target.remove());
    cashLogTweens = [];
    UI.updateStatusBar(GameManager.company);
  };
  UI.updateStatusBar = function (company) {
    if (company) {
      renderCashLog(company);
      const cash = company.cash,
        cashText = UI.getShortNumberString(cash),
        moneyElement = $("#money"),
        moneyDom = moneyElement.get(0);
      // Đỏ khi âm tiền, xanh khi dương
      moneyDom &&
        (0 > cash
          ? (moneyElement.removeClass("green"), moneyElement.addClass("red"))
          : (moneyElement.removeClass("red"), moneyElement.addClass("green")),
        (moneyDom.innerText = cashText));
      const currentDate = company.getCurrentDate();
      const dateText = "Y{0} M{1} W{2}"
        .localize("date display")
        .format(currentDate.year, currentDate.month, currentDate.week);
      dateElement || (dateElement = $("#date"));
      dateElement && dateElement.text(dateText);
      UI.updateGameSpeedIndicator();
      weekProgressElement || (weekProgressElement = $("#weekProgression"));
      // 4 chấm tiến độ trong tuần: sáng dần theo phần lẻ của currentWeek
      if (weekProgressElement) {
        let weekFraction = (GameManager.company.currentWeek % 4) + 1;
        weekFraction -= Math.floor(weekFraction);
        const progressStep =
          0.25 >= weekFraction ? 0 : 0.5 >= weekFraction ? 1 : 0.75 >= weekFraction ? 2 : 3;
        if (weekProgressElement.currentProgress != progressStep) {
          const dotNumbers = [1, 2, 3, 4];
          for (let dotIndex = 0; dotIndex < dotNumbers.length; dotIndex++)
            weekProgressElement
              .find(".p" + dotNumbers[dotIndex])
              .css("opacity", dotIndex <= progressStep ? 1 : 0);
          weekProgressElement.currentProgress = progressStep;
        }
      }
      const fansText = UI.getShortNumberString(company.fans);
      const fansDom = $("#fans").get(0);
      if (fansDom) fansDom.innerText = "{0} Fans".localize().format(fansText);
      trendContainer || (trendContainer = $("#trendContainer"));
      // Hiện nhãn trend đang chạy (nếu có), ẩn khi trend không có label
      company && company.flags.trends
        ? trendContainer.trend != company.flags.trends.currentTrend &&
          ((trendContainer.trend = company.flags.trends.currentTrend),
          trendContainer.trend && trendContainer.trend.label
            ? trendContainer.text(trendContainer.trend.label).addClass("statusBar").show()
            : trendContainer.removeClass("statusBar").hide())
        : trendContainer.hide();
    }
  };
  UI.updateGameSpeedIndicator = function () {
    (!speedIndicatorElement || 0 === speedIndicatorElement.length) &&
      (speedIndicatorElement = $("#speedIndicator"));
    if (!speedIndicatorElement || 0 === speedIndicatorElement.length) return;
    const paused = GameManager.isGamePaused && GameManager.isGamePaused(),
      speedName = GameManager.getGameSpeedName ? GameManager.getGameSpeedName() : "normal",
      label = GameManager.getGameSpeedLabel ? GameManager.getGameSpeedLabel() : "";
    speedIndicatorElement
      .removeClass("paused slow normal fast super-fast extra-fast custom")
      .addClass(paused ? "paused" : speedName);
    speedIndicatorElement.find(".gameSpeedValue").text(paused ? "0x" : label);
  };
  cashLogTweens = [];
  // Mỗi tick: đồng bộ opacity do Tween điều khiển vào CSS thật của phần tử
  (function () {
    GameManager.addTickListener(function () {
      if (0 != cashLogTweens.length)
        for (let i = 0; i < cashLogTweens.length; i++) {
          let target = cashLogTweens[i]._target;
          undefined != target.opacity && target.css({ opacity: target.opacity });
        }
    });
  })();
  // Render các dòng cash log (+fan change) thành item bay lên rồi mờ dần
  renderCashLog = function (company) {
    if (company.cashLog.length) {
      const container = $("#cashLogContainer"),
        entries = [];
      company.fansChange && entries.push({ amount: company.fansChange, label: "fans".localize() });
      entries.addRange(company.cashLog);
      for (let i = 0; i < entries.length; i++) {
        let entry = entries[i],
          itemElement = $(
            '<div class="cashLogItem"><div class="cashLogAmount"></div><div class="cashLogLabel"></div></div>'
          );
        itemElement
          .find(".cashLogAmount")
          .text(UI.getShortNumberString(Math.floor(entry.amount)))
          .addClass(0 > entry.amount ? "red" : "green");
        itemElement.find(".cashLogLabel").text(entry.label);
        itemElement.opacity = 0.5;
        let tween = createjs.Tween.get(itemElement)
          .to({ opacity: 1 }, 200)
          .wait(1500)
          .to({ opacity: 0 }, 400)
          .call(function (finishedTween) {
            cashLogTweens.remove(finishedTween);
            this.remove();
          });
        container.prepend(itemElement);
        cashLogTweens.push(tween);
      }
      // Biến động > 5000 thì kêu tiếng "cash"
      5e3 <
        Math.abs(
          company.cashLog.sum(function (entry) {
            return entry.amount;
          })
        ) && Sound.playSoundOnce("cash", 0.2);
      company.cashLog.length = 0;
      company.fansChange && ((company.fans += company.fansChange), (company.fansChange = 0));
    }
  };
})();
