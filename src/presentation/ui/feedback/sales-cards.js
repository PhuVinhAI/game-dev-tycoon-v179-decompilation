/**
 * presentation/ui/feedback/sales-cards.js — Thẻ doanh số (sales card) góc màn hình.
 * Mở rộng UI: addSalesCard / updateSalesCard / clearSalesCards / removeSalesCard.
 *
 * Mỗi game/console đang bán có 1 thẻ: tên + rank + bộ đếm unit + đồ thị cột
 * vẽ bằng createjs.Stage (mỗi cột = doanh thu 1 tuần trong salesCashLog).
 * Màu cột: xanh lá = game, xanh dương = console (đơn giá = consoleUnitPrice),
 * đỏ = phí bảo trì MMO. Tween (createjs.Tween) không chạy theo Ticker mặc định
 * mà được tick thủ công qua GameManager.addTickListener (như reviews.js).
 *
 * Tham số addSalesCard (12): id, title, currentSalesCash, totalSalesCash,
 *   unitsSold, currentSalesRank, salesCashLog, nextSalesCash, unitPrice,
 *   nextMaintenance, maintenanceLog, royaltyRate (console chỉ truyền 9 đầu).
 * Tham số updateSalesCard (9): id, unitsSold, nextSalesCash, salesCashLog,
 *   unitPrice, currentSalesRank, nextMaintenance, maintenanceLog, royaltyRate.
 *
 * Lưu ý đáng chú ý (giữ nguyên):
 * - BUG GỐC trong rebuildCard: nhánh cắt log >=40 cột tham chiếu biến toàn cục
 *   KHÔNG TỒN TẠI `stageObject` -> ReferenceError khi load save có game/MMO đã
 *   bán >= 40 tuần (không sửa để giữ nguyên).
 * - updateSalesCard: tham số nextMaintenance bị ghi đè ngay làm card object
 *   (giá trị bảo trì thật không bao giờ được đọc trong update).
 * - removeSalesCard: tham số thứ 2 (animate) không được dùng.
 * - Tick listener khai báo 2 tham số nhưng GameManager chỉ truyền 1 -> tham số
 *   thứ 2 luôn undefined, điều kiện !paused luôn đúng (nhánh chết).
 */

import { UI } from "../init.js";
import { Sales } from "../../../domain/simulation/sales.js";
import { GameManager } from "../../../core/game-manager.js";
import { CharacterState } from "../../../domain/models/character.js";
import { Sound } from "../../../core/sound.js";
import { General } from "../../../domain/simulation/general.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  let createCard, rebuildCard, createBarShape, updateCardLabels, activeTweens;

  // Danh sách card đang hiển thị: { id, stage, card, currentSalesRank, unitsSold,
  // shapes[], maintenanceShapes[] } (gốc: var a)
  let salesCards = [];
  // Tạo card mới (tuần bán đầu tiên) hoặc dựng lại từ log (load save).
  // Lưu ý: id bị tái sử dụng làm card object; title bị tái sử dụng làm cột
  // doanh số/cột bảo trì; currentSalesCash bị tái sử dụng làm phần-tuần-còn-lại
  // rồi làm mốc unit đích của tween.
  UI.addSalesCard = function (
    id,
    title,
    currentSalesCash,
    totalSalesCash,
    unitsSold,
    currentSalesRank,
    salesCashLog,
    nextSalesCash,
    unitPrice,
    nextMaintenance,
    maintenanceLog,
    royaltyRate
  ) {
    // Load giữa chừng mà log trống: mồi log bằng doanh số hiện có.
    currentSalesCash < totalSalesCash &&
      0 < currentSalesCash &&
      0 === salesCashLog.length &&
      salesCashLog.push(currentSalesCash);
    // 1 entry = tuần đầu: cột đầu tiên mọc dần theo phần tuần còn lại, bộ đếm unit
    // tween tới unit dự kiến (hợp đồng publisher: tiền royalty / royaltyRate / đơn giá).
    // Cột bảo trì (MMO) cao theo tỉ lệ unit bảo trì / unit đích.
    1 === salesCashLog.length
      ? ((id = createCard(id, title, currentSalesRank, unitsSold)),
        (title = createBarShape(unitPrice != Sales.consoleUnitPrice)),
        id.stage.addChild(title),
        (title.y = 51),
        (title.width = 223),
        (id.shapes = [title]),
        salesCards.push(id),
        (currentSalesCash =
          1 - (GameManager.company.currentWeek - Math.floor(GameManager.company.currentWeek))),
        activeTweens.push(createjs.Tween.get(title).to({ y: 0, height: 51 }, 7500 * currentSalesCash)),
        (currentSalesCash = unitsSold),
        nextSalesCash
          ? ((currentSalesCash = royaltyRate
              ? unitsSold + nextSalesCash / royaltyRate / unitPrice
              : unitsSold + nextSalesCash / unitPrice),
            activeTweens.push(
              createjs.Tween.get(id).wait(500).to({ unitsSold: currentSalesCash }, 7500)
            ))
          : activeTweens.push(createjs.Tween.get(id).wait(500).to({ unitsSold: unitsSold }, 7500)),
        nextMaintenance &&
          ((title = createBarShape("maintenance")),
          id.stage.addChild(title),
          (title.y = 51),
          (title.width = 223),
          (id.maintenanceShapes = [title]),
          activeTweens.push(
            createjs.Tween.get(title).to(
              {
                y: 51 - (nextMaintenance / unitPrice / currentSalesCash) * 51,
                height: (nextMaintenance / unitPrice / currentSalesCash) * 51,
              },
              7500
            )
          )))
      : 1 < salesCashLog.length &&
        rebuildCard(
          id,
          title,
          currentSalesRank,
          unitsSold,
          salesCashLog,
          unitPrice,
          maintenanceLog,
          royaltyRate
        );
  };
  // (gốc: var b) Tạo DOM card từ template + createjs.Stage trên canvas 223x51.
  // Lưu ý: tham số title bị tái sử dụng làm canvas rồi làm stage.
  ((createCard = function (id, title, rank, unitsSold) {
    const container = $("#gameSalesContainer"),
      card = $("#gameSalesCardTemplate").clone();
    card.removeAttr("id");
    card.rankElement = card.find(".gameSalesRankLabel");
    card.unitsElement = card.find(".gameSalesUnitsLabel");
    card.find(".gameNameLabel").text(title);
    updateCardLabels(card, rank, unitsSold, { currentRankText: "", currentUnitsText: "" });
    container.append(card);
    title = card.find(".gameSalesCardCanvas");
    title = new createjs.Stage(title[0]);
    title.canvas.height = 51;
    title.canvas.width = 223;
    card.on("click", function (event) {
      UI.salesContainerClick(event, id);
    });
    const reportButton = card.find(".gameSalesCardReportButton");
    const reportGame = GameManager.company.getGameById(id);
    reportGame && reportGame.canDoPostMortem && reportGame.canDoPostMortem() && reportButton.show();
    reportButton.on("click", function (event) {
      event.stopPropagation();
      UI.salesCardReportClick(id);
    });
    return {
      id: id,
      stage: title,
      card: card,
      currentSalesRank: rank,
      unitsSold: unitsSold,
      reportButton: reportButton,
    };
  }),
    // (gốc: var c) Dựng lại card từ salesCashLog (khi load save): vẽ tĩnh mỗi
    // tuần 1 cột, cao theo tỉ lệ với tuần lớn nhất; có bảo trì thì vẽ xen kẽ
    // (cột thấp hơn vẽ sau để nằm trên).
    // Lưu ý: id bị tái sử dụng làm card object; title làm giá trị max của
    // log; rank làm số cột; unitsSold làm mảng cột; royaltyRate làm biến lặp.
    // BUG GỐC: nhánh cắt log >=40 dùng biến toàn cục không tồn tại `stageObject`
    // -> ReferenceError (xem đầu file) — GIỮ NGUYÊN.
    (rebuildCard = function (
      id,
      title,
      rank,
      unitsSold,
      salesCashLog,
      unitPrice,
      maintenanceLog,
      royaltyRate
    ) {
      let bar, barHeight;

      id = createCard(id, title, rank, unitsSold);
      40 <= salesCashLog.length &&
        (stageObject.stage.removeChild(stageObject.shapes[0]),
        stageObject.shapes.remove(stageObject.shapes[0]),
        salesCashLog.splice(0, 1),
        maintenanceLog &&
          (stageObject.stage.removeChild(stageObject.maintenanceShapes[0]),
          stageObject.maintenanceShapes.remove(stageObject.maintenanceShapes[0]),
          maintenanceLog.splice(0, 1)));
      title = salesCashLog.max(function (cash) {
        return cash;
      });
      rank = salesCashLog.length;
      unitsSold = [];
      id.maintenanceShapes = [];
      if (maintenanceLog)
        for (royaltyRate = 0; royaltyRate < rank; royaltyRate++) {
          ((bar = unitPrice != Sales.consoleUnitPrice), (bar = createBarShape(bar)));
          bar.scaleX = 1 / rank - 0.01;
          bar.x = (223 / rank) * royaltyRate;
          barHeight = (salesCashLog[royaltyRate] / title) * 51;
          bar.y = 51 - barHeight;
          bar.scaleY = barHeight / 51;
          unitsSold.push(bar);
          let maintenanceBar = createBarShape("maintenance");
          maintenanceBar.scaleX = 1 / rank - 0.01;
          maintenanceBar.x = (223 / rank) * royaltyRate;
          barHeight = (maintenanceLog[royaltyRate] / unitPrice / title) * 51;
          maintenanceBar.y = 51 - barHeight;
          maintenanceBar.scaleY = barHeight / 51;
          id.maintenanceShapes.push(maintenanceBar);
          salesCashLog[royaltyRate] > maintenanceLog[royaltyRate]
            ? (id.stage.addChild(bar), id.stage.addChild(maintenanceBar))
            : (id.stage.addChild(maintenanceBar), id.stage.addChild(bar));
        }
      else
        for (royaltyRate = 0; royaltyRate < rank; royaltyRate++)
          ((bar = unitPrice != Sales.consoleUnitPrice),
            (bar = createBarShape(bar)),
            id.stage.addChild(bar),
            (bar.scaleX = 1 / rank - 0.01),
            (bar.x = (223 / rank) * royaltyRate),
            (barHeight = (salesCashLog[royaltyRate] / title) * 51),
            (bar.y = 51 - barHeight),
            (bar.scaleY = barHeight / 51),
            unitsSold.push(bar));
      id.stage.update();
      id.shapes = unitsSold;
      salesCards.push(id);
    }),
    // (gốc: var f) Tạo 1 cột đồ thị 223x51: "maintenance" = đỏ, truthy (game) =
    // xanh lá, falsy (console) = xanh dương.
    (createBarShape = function (kind) {
      const shape = new createjs.Shape();
      shape.alpha = 1;
      shape.x = 0;
      const graphics = shape.graphics;
      "maintenance" === kind
        ? graphics.beginFill(createjs.Graphics.getRGB(255, 0, 0, 1))
        : kind
          ? graphics.beginFill(createjs.Graphics.getRGB(86, 216, 86, 1))
          : graphics.beginFill(createjs.Graphics.getRGB(0, 191, 255, 1));
      graphics.drawRect(0, 0, 223, 51);
      graphics.closePath();
      return shape;
    }),
    // (gốc: var d) Cập nhật nhãn Rank/Units trên card; state giữ chuỗi đã hiển
    // thị để chỉ đụng DOM khi giá trị đổi (gọi mỗi tick).
    (updateCardLabels = function (card, rank, units, state) {
      let rankText = "",
        unitsText = "";
      0 < rank && (rankText = "Rank: ".localize() + rank);
      unitsText = "Units: ".localize() + UI.getShortNumberString(Math.floor(units));
      state.currentRankText != rankText &&
        (card.rankElement.text(rankText), (state.currentRankText = rankText));
      state.currentUnitsText != unitsText &&
        (card.unitsElement.text(unitsText), (state.currentUnitsText = unitsText));
    }));
  const updateReportButton = function (cardObj) {
    const game = GameManager.company.getGameById(cardObj.id);
    game && game.canDoPostMortem && game.canDoPostMortem()
      ? cardObj.reportButton.show()
      : cardObj.reportButton.hide();
  };
  // Cập nhật card mỗi tuần: nén các cột cũ lại (tween 500ms), thêm cột mới mọc
  // dần (tween 7500ms), tween bộ đếm unit; có bảo trì thì thêm cột đỏ tương ứng
  // (cột thấp hơn vẽ sau để nằm trên).
  // QUIRK gốc: tham số nextMaintenance bị ghi đè ngay làm CARD OBJECT (giá trị
  // thật không được dùng); tham số rank bị tái sử dụng làm stage; tham số
  // unitsSold bị tái sử dụng làm cột bảo trì mới.
  UI.updateSalesCard = function (
    id,
    unitsSold,
    nextSalesCash,
    salesCashLog,
    unitPrice,
    rank,
    nextMaintenance,
    maintenanceLog,
    royaltyRate
  ) {
    let maxCash, barCount, barWidth, newBar, shapeCount, i, barHeight, barScaleX;

    undefined === nextSalesCash && (nextSalesCash = 0);
    if (
      (nextMaintenance = salesCards.first(function (card) {
        return card.id === id;
      }))
    ) {
      nextMaintenance.currentSalesRank = rank;
      rank = nextMaintenance.stage;
      // Quá 40 cột: bỏ cột đầu (ở đây dùng đúng card, không như rebuildCard).
      40 <= salesCashLog.length &&
        (nextMaintenance.stage.removeChild(nextMaintenance.shapes[0]),
        nextMaintenance.shapes.remove(nextMaintenance.shapes[0]),
        salesCashLog.splice(0, 1),
        maintenanceLog &&
          (nextMaintenance.stage.removeChild(nextMaintenance.maintenanceShapes[0]),
          nextMaintenance.maintenanceShapes.remove(nextMaintenance.maintenanceShapes[0]),
          maintenanceLog.splice(0, 1)));
      for (
        maxCash = salesCashLog.max(function (cash) {
          return cash;
        }),
          barCount = salesCashLog.length,
          barWidth = 223 / barCount,
          newBar = unitPrice != Sales.consoleUnitPrice,
          shapeCount = nextMaintenance.shapes.length,
          i = 0;
        i < shapeCount;
        i++
      ) {
        ((barHeight = (salesCashLog[i] / maxCash) * 51), (barScaleX = 1 / barCount - 0.01));
        activeTweens.push(
          createjs.Tween.get(nextMaintenance.shapes[i]).to(
            { scaleX: barScaleX, x: (223 / barCount) * i, y: 51 - barHeight, scaleY: barHeight / 51 },
            500
          )
        );
      }
      newBar = createBarShape(newBar);
      newBar.y = 51;
      newBar.x = 223 - barWidth;
      newBar.scaleX = 1 / barCount - 0.01;
      nextMaintenance.shapes.push(newBar);
      barHeight = 51 * (salesCashLog.last() / maxCash);
      activeTweens.push(
        createjs.Tween.get(newBar)
          .wait(500)
          .to({ y: 51 - barHeight, scaleY: barHeight / 51 }, 7500)
      );
      royaltyRate || (royaltyRate = 1);
      activeTweens.push(
        createjs.Tween.get(nextMaintenance)
          .wait(500)
          .to({ unitsSold: unitsSold + nextSalesCash / royaltyRate / unitPrice }, 7500)
      );
      if (maintenanceLog) {
        for (i = 0; i < nextMaintenance.maintenanceShapes.length; i++)
          ((barHeight = (maintenanceLog[i] / maxCash) * 51),
            (barScaleX = 1 / barCount - 0.01),
            activeTweens.push(
              createjs.Tween.get(nextMaintenance.maintenanceShapes[i]).to(
                {
                  scaleX: barScaleX,
                  x: (223 / barCount) * i,
                  y: 51 - barHeight,
                  scaleY: barHeight / 51,
                },
                500
              )
            ));
        unitsSold = createBarShape("maintenance");
        unitsSold.y = 51;
        unitsSold.x = 223 - barWidth;
        unitsSold.scaleX = 1 / barCount - 0.01;
        salesCashLog.last() > maintenanceLog.last()
          ? (rank.addChild(newBar), rank.addChild(unitsSold))
          : (rank.addChild(unitsSold), rank.addChild(newBar));
        nextMaintenance.maintenanceShapes.push(unitsSold);
        barHeight = 51 * (maintenanceLog.last() / maxCash);
        activeTweens.push(
          createjs.Tween.get(unitsSold)
            .wait(500)
            .to({ y: 51 - barHeight, scaleY: barHeight / 51 }, 7500)
        );
      } else rank.addChild(newBar);
      updateReportButton(nextMaintenance);
    }
  };
  // Gỡ toàn bộ card (về menu/load game khác).
  UI.clearSalesCards = function () {
    salesCards.forEach((card) => {
      UI.removeSalesCard(card.id, false);
    });
    $("#gameSalesContainer").empty();
    salesCards = [];
  };
  // Gỡ 1 card (trượt lên rồi xoá DOM). QUIRK gốc: tham số animate không được dùng.
  UI.removeSalesCard = function (id, animate) {
    const found = salesCards.first(function (card) {
      return card.id === id;
    });
    found &&
      (found.card.off("click"),
      found.card.slideUp("slow", function () {
        $(this).remove();
      }),
      salesCards.remove(found));
  };
  // (gốc: var k) Các tween đang chạy — tick thủ công ở listener dưới.
  activeTweens = [];
  // Tick thủ công: chạy tween rồi vẽ lại stage + nhãn của mọi card.
  // QUIRK gốc: GameManager chỉ truyền 1 đối số nên skipFlag luôn undefined
  // (điều kiện !skipFlag luôn đúng); mảng activeTweens không bao giờ được dọn.
  GameManager.addTickListener(function (deltaTime, skipFlag) {
    let i;
    if (activeTweens && 0 < activeTweens.length && !skipFlag) {
      for (i = 0; i < activeTweens.length; i++) activeTweens[i].tick(deltaTime, false);
      for (i = 0; i < salesCards.length; i++)
        (salesCards[i].stage.update(),
          updateCardLabels(
            salesCards[i].card,
            salesCards[i].currentSalesRank,
            salesCards[i].unitsSold,
            salesCards[i]
          ));
    }
  }, true);
  UI.salesCardReportClick = function (gameId) {
    const game = GameManager.company.getGameById(gameId);
    if (!game || !game.canDoPostMortem()) return;
    const freeStaff = GameManager.company.staff.first(function (s) {
      return s.state === CharacterState.Idle;
    });
    if (!freeStaff) return;
    Sound.click();
    GameManager.uiSettings.selectedChar = freeStaff.id;
    freeStaff.flags.postMortemGameId = gameId;
    const pm = runtimeGlobals.Training.postMortem;
    pm.duration = pm.baseDuration * General.getGameSizeDurationFactor(game.gameSize);
    GameManager.research(pm, "training");
    const cardObj = salesCards.first(function (c) {
      return c.id === gameId;
    });
    cardObj && cardObj.reportButton && cardObj.reportButton.hide();
  };
})();
