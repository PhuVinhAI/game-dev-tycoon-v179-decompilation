/**
 * Maintenance — card bảo trì console custom (panel #consoleMaintenanceContainer, click
 * cuộn tới lab phần cứng): đồ thị cột chồng maintenance (đỏ) / repair (xanh lá) theo
 * tuần trên canvas 180×105 — vùng vẽ x=60 rộng 115, đáy y=105, cột cao tối đa 70px,
 * thang đo max(99, đỉnh log), 2 đường kẻ ngưỡng 66/99 — kèm thanh dọc satisfaction
 * đổi màu HSL đỏ→xanh theo backlog; log giữ tối đa 30 cột (trượt trái, CẮT luôn
 * mảng log trên object console — ảnh hưởng save), tween qua activeTweens tick theo
 * giờ game.
 *
 * BUG GỐC GIỮ NGUYÊN (xác minh beautified.js 8020/8023/8028/7942):
 * - clearMaintenanceCards truyền record.id (số) vào removeMaintenanceCard vốn mong
 *   OBJECT (đọc .id) → first() so id === undefined không bao giờ khớp → card.remove()
 *   không chạy; vô hại vì ngay sau đó empty() cả container.
 * - updateSatisfaction: nhánh `122 <` CHẾT (đứng sau `99 <` trong chuỗi ternary nên
 *   không bao giờ tới); khoảng 66..99 không đổi satisfaction.
 * - rebuildCardFromLog gán record.maintenanceShapes = [] nhưng không bao giờ đổ vào
 *   (cột nằm ở record.shapes) — property chết.
 * - Tick listener khai 2 tham số nhưng GameManager chỉ gọi 1 đối số → `!unused` luôn
 *   true, lại còn được kiểm tra HAI lần trong cùng điều kiện.
 * - removeMaintenanceCard: tham số thứ 2 nhận !1 từ call site nhưng KHÔNG dùng.
 */
(function() {
  var cards = [];
  // Tạo card khi console có entry maintenanceLog đầu tiên (1 cột, mọc bằng tween);
  // log nhiều hơn 1 (load save) → dựng lại nguyên đồ thị qua rebuildCardFromLog.
  // tmpK: (1) cột đỏ maintenance → (2) cột xanh repair → (3) đường kẻ 1 → (4) ProgressBarVisual.
  // tmpU: (1) chiều cao cột đầu (px) → (2) đường kẻ 2.
  UI.addMaintenanceCard = function(consolePlatform) {
    if (1 <= consolePlatform.maintenanceLog.length)
      if (1 === consolePlatform.maintenanceLog.length) {
        var record = createCardRecord(consolePlatform),
          tmpK = createBarShape(!0);
        record.stage.addChild(tmpK);
        tmpK.x = 60;
        tmpK.y = 105;
        tmpK.width = 115;
        tmpK.scaleY = 0;
        var tmpU = consolePlatform.maintenanceLog[0] / 99 * 70;
        activeTweens.push(createjs.Tween.get(tmpK).to({ y: 105 - tmpU, scaleY: tmpU / 70 }, 300));
        record.shapes = [tmpK];
        tmpK = createBarShape(!1);
        record.stage.addChild(tmpK);
        tmpK.x = 60;
        tmpK.y = 105;
        tmpK.scaleY = 0;
        tmpK.width = 115;
        record.repairShapes = [tmpK];
        tmpK = createLine();
        tmpU = createLine();
        record.lines = [tmpK, tmpU];
        updateThresholdLines(record);
        record.stage.addChild(tmpK);
        record.stage.addChild(tmpU);
        tmpK = new ProgressBarVisual;
        tmpK.alpha = 1;
        tmpK.progress = 0.5;
        tmpK.width = 20;
        tmpK.height = 65;
        tmpK.x = 10;
        tmpK.y = 33;
        tmpK.isHorizontal = !1;
        record.stage.addChild(tmpK);
        record.progressBar = tmpK;
        cards.push(record);
        consolePlatform.repairPointsLog || (consolePlatform.repairPointsLog = [0])
      } else rebuildCardFromLog(consolePlatform)
  };
  // Đường kẻ ngưỡng mảnh (115×0.5, xám đậm) — y đặt sau qua updateThresholdLines.
  var createLine = function() { var line = new createjs.Shape;
      line.alpha = 1;
      line.x = 60; var gfx = line.graphics;
      gfx.beginFill(createjs.Graphics.getRGB(45, 45, 45, 1));
      gfx.drawRect(0, 0, 115, 0.5);
      gfx.closePath(); return line },
    // Nhân bản template card, gắn click cuộn về zone 0 (lab phần cứng), cache nhanh
    // .title/.points lên jQuery object, dựng Stage createjs 180×105.
    // tmpB: (1) container #consoleMaintenanceContainer → (2) phần tử canvas → (3) Stage.
    createCardRecord = function(consolePlatform) {
      var tmpB = $("#consoleMaintenanceContainer"),
        card = $("#consoleMainCardTemplate").clone();
      card.clickExcl(function() { VisualsManager.scrollToZone(0, !0) });
      card.removeAttr("id");
      card.title = card.find(".title");
      card.points = card.find(".points");
      setCardTitle(card, consolePlatform.name);
      setBacklogText(card, consolePlatform.maintenancePoints);
      tmpB.append(card);
      tmpB = card.find(".consoleMainCardGroupCanvas");
      tmpB = new createjs.Stage(tmpB[0]);
      tmpB.canvas.height = 105;
      tmpB.canvas.width = 180;
      return { id: consolePlatform.id, stage: tmpB, card: card, console: consolePlatform }
    },
    // Cột 115×70 neo x=60: đỏ (maintenance) hoặc xanh lá (repair) — co bằng scaleX/scaleY.
    createBarShape = function(isMaintenance) { var bar = new createjs.Shape;
      bar.alpha = 1;
      bar.x = 60; var gfx = bar.graphics;
      isMaintenance ? gfx.beginFill(createjs.Graphics.getRGB(255, 0, 0, 1)) : gfx.beginFill(createjs.Graphics.getRGB(86, 216, 86, 1));
      gfx.drawRect(0, 0, 115, 70);
      gfx.closePath(); return bar },
    // Tên console co chữ vừa 180px.
    // tmpC (tham số thứ 3 — call site không truyền): (1) bề rộng đo ở 14pt → (2) cỡ chữ.
    setCardTitle = function(card, name, tmpC) {
      tmpC = UI.getMeasuredWidth(name,
        14);
      tmpC = Math.min(180 / tmpC * 14, 14);
      card.title.css("font-size", tmpC + "pt");
      card.title.text(name)
    },
    setBacklogText = function(card, points) { card.points.text("Backlog: {0}".localize().format(points)) },
    // Đặt lại y hai đường kẻ ngưỡng 66/99 theo thang đo hiện tại (re-add lên trên cùng).
    updateThresholdLines = function(record) { record.stage.removeChild(record.lines[0]);
      record.stage.removeChild(record.lines[1]); var maxValue = Math.max(99, record.console.maintenanceLog.max(function(value) { return value }));
      record.lines[0].y = 105 - 66 / maxValue * 70;
      record.lines[1].y = 105 - 99 / maxValue * 70;
      record.stage.addChild(record.lines[0]);
      record.stage.addChild(record.lines[1]) },
    // Dựng lại nguyên đồ thị từ log (load save): mỗi tuần một cặp cột đỏ/xanh chia đều
    // bề rộng, satisfaction bar theo giá trị đã lưu.
    // tmpD (tham số): (1) console → (2) đường kẻ 1.
    // tmpK: (1) ProgressBarVisual satisfaction → (2) mảng cột maintenance (thành .shapes).
    // tmpL: (1) thang đo max → (2) đường kẻ 2.
    rebuildCardFromLog = function(tmpD) {
      var record = createCardRecord(tmpD),
        tmpK = new ProgressBarVisual;
      tmpK.alpha = 1;
      tmpK.progress = tmpD.satisFaction.clamp(0, 1);
      tmpK.color =
        createjs.Graphics.getHSL(80 * tmpD.satisFaction.clamp(0, 1), 100, 50);
      tmpK.width = 20;
      tmpK.height = 65;
      tmpK.x = 10;
      tmpK.y = 33;
      tmpK.isHorizontal = !1;
      record.stage.addChild(tmpK);
      record.progressBar = tmpK;
      var tmpL = Math.max(99, tmpD.maintenanceLog.max(function(value) { return value })),
        barCount = tmpD.maintenanceLog.length,
        tmpK = [];
      // QUIRK: maintenanceShapes gán rỗng nhưng không bao giờ đổ vào — property chết.
      record.maintenanceShapes = [];
      record.repairShapes = [];
      for (var i = 0; i < barCount; i++) {
        var maintBar = createBarShape(!0);
        maintBar.scaleX = 1 / barCount;
        maintBar.x = 60 + 115 / barCount * i;
        var barHeight = tmpD.maintenanceLog[i] / tmpL * 70;
        maintBar.y = 105 - barHeight;
        maintBar.scaleY = barHeight / 70;
        tmpK.push(maintBar);
        var repairBar = createBarShape(!1);
        repairBar.scaleX = 1 / barCount;
        repairBar.x = 60 + 115 / barCount * i;
        barHeight = tmpD.repairPointsLog[i] / tmpL * 70;
        repairBar.y = 105 - barHeight;
        repairBar.scaleY =
          barHeight / 70;
        record.repairShapes.push(repairBar);
        record.stage.addChild(maintBar);
        record.stage.addChild(repairBar)
      }
      tmpD = createLine();
      tmpL = createLine();
      record.lines = [tmpD, tmpL];
      updateThresholdLines(record);
      record.stage.update();
      record.shapes = tmpK;
      cards.push(record)
    };
  // Tuần mới: cắt log quá 30 cột (splice cả log trên console — ảnh hưởng save), pad
  // repairPointsLog + reset repairPoints, tween dồn các cột cũ sang trái 500ms rồi
  // mọc cột mới 300ms ở mép phải (x = 175 − bề rộng cột).
  // tmpA: (1) số cột hiện có → (2) cột maintenance mới.
  UI.updateMaintenanceCard = function(consolePlatform) {
    var record = cards.first(function(candidate) { return candidate.id === consolePlatform.id });
    record || (UI.addMaintenanceCard(consolePlatform), record = cards.first(function(candidate) { return candidate.id === consolePlatform.id }));
    setBacklogText(record.card, consolePlatform.maintenancePoints);
    if (record && record.shapes.length < consolePlatform.maintenanceLog.length) {
      var stage = record.stage,
        newRepairBar, maxValue = Math.max(99, consolePlatform.maintenanceLog.max(function(value) { return value })),
        barCount = consolePlatform.maintenanceLog.length,
        barWidth = 115 / barCount;
      30 <= consolePlatform.maintenanceLog.length &&
        (record.stage.removeChild(record.shapes[0]), record.shapes.remove(record.shapes[0]), consolePlatform.maintenanceLog.splice(0, 1), record.stage.removeChild(record.repairShapes[0]), record.repairShapes.remove(record.repairShapes[0]), consolePlatform.repairPointsLog.splice(0, 1), barCount--);
      consolePlatform.repairPointsLog.length < consolePlatform.maintenanceLog.length && (consolePlatform.repairPointsLog.push(0), consolePlatform.repairPoints = 0, newRepairBar = createBarShape(!1), newRepairBar.y = 105, newRepairBar.x = 175 - barWidth, newRepairBar.scaleX = 1 / barCount, newRepairBar.scaleY = 0, record.repairShapes.push(newRepairBar));
      for (var tmpA = record.shapes.length, i = 0; i < tmpA; i++) {
        var barHeight = consolePlatform.maintenanceLog[i] / maxValue * 70,
          barScaleX = 1 / barCount;
        activeTweens.push(createjs.Tween.get(record.shapes[i]).to({
          scaleX: barScaleX,
          x: 60 + 115 / barCount * i,
          y: 105 - barHeight,
          scaleY: barHeight / 70
        }, 500))
      }
      tmpA = createBarShape(!0);
      tmpA.y = 105;
      tmpA.x = 175 - barWidth;
      tmpA.scaleX = 1 / barCount;
      tmpA.scaleY = 0;
      record.shapes.push(tmpA);
      barHeight = 70 * (consolePlatform.maintenanceLog.last() / maxValue);
      activeTweens.push(createjs.Tween.get(tmpA).wait(500).to({ y: 105 - barHeight, scaleY: barHeight / 70 }, 300));
      for (i = 0; i < record.repairShapes.length; i++) barHeight = consolePlatform.repairPointsLog[i] / maxValue * 70, barScaleX = 1 / barCount, activeTweens.push(createjs.Tween.get(record.repairShapes[i]).to({ scaleX: barScaleX, x: 60 + 115 / barCount * i, y: 105 - barHeight, scaleY: barHeight / 70 }, 500));
      stage.addChild(tmpA);
      newRepairBar && stage.addChild(newRepairBar);
      updateThresholdLines(record)
    }
  };
  // Cập nhật cột repair tuần hiện tại (đặt thẳng, không tween) + nhãn backlog.
  // tmpD: (1) thang đo max → (2) chiều cao cột (px).
  UI.updateRepairPoints = function(consolePlatform) {
    var record = cards.first(function(candidate) { return candidate.id === consolePlatform.id });
    if (record) {
      var tmpD =
        Math.max(99, consolePlatform.maintenanceLog.max(function(value) { return value }));
      consolePlatform.repairPointsLog[consolePlatform.repairPointsLog.length - 1] = consolePlatform.repairPoints;
      var tmpD = 70 * (consolePlatform.repairPointsLog.last() / tmpD),
        repairBar = record.repairShapes.last();
      repairBar.y = 105 - tmpD;
      repairBar.scaleY = tmpD / 70;
      setBacklogText(record.card, consolePlatform.maintenancePoints)
    }
  };
  // BUG GỐC: truyền record.id (số) — removeMaintenanceCard đọc .id của nó ra undefined
  // nên không xoá gì; container được empty() ngay sau đó nên không lộ.
  UI.clearMaintenanceCards = function() { cards.forEach(function(record) { UI.removeMaintenanceCard(record.id, !1) });
    $("#consoleMaintenanceContainer").empty();
    cards = [] };
  // unused: call site truyền !1 nhưng không dùng — giữ.
  UI.removeMaintenanceCard = function(consolePlatform, unused) { var record = cards.first(function(candidate) { return candidate.id === consolePlatform.id });
    record && (record.card.remove(), cards.remove(record)) };
  // Mỗi tick: backlog thấp kéo satisfaction lên, cao kéo xuống (nhánh 122 chết — xem
  // header), clamp −0.3..1.3; thanh hiển thị clamp 0..1, màu HSL hue 0→80 (đỏ→xanh).
  var updateSatisfaction =
    function(consolePlatform, elapsedMs) { var record = cards.first(function(candidate) { return candidate.id === consolePlatform.id });
      consolePlatform.satisFaction || (consolePlatform.satisFaction = 1);
      33 > consolePlatform.maintenancePoints ? consolePlatform.satisFaction += 0.04 * elapsedMs / 500 : 66 > consolePlatform.maintenancePoints ? consolePlatform.satisFaction += 0.02 * elapsedMs / 500 : 99 < consolePlatform.maintenancePoints ? consolePlatform.satisFaction -= 0.02 * elapsedMs / 350 : 122 < consolePlatform.maintenancePoints && (consolePlatform.satisFaction -= 0.04 * elapsedMs / 350);
      consolePlatform.satisFaction = consolePlatform.satisFaction.clamp(-0.3, 1.3);
      record.progressBar.progress = consolePlatform.satisFaction.clamp(0, 1);
      record.progressBar.color = createjs.Graphics.getHSL(80 * consolePlatform.satisFaction.clamp(0, 1), 100, 50) },
    activeTweens = [];
  // Tick theo giờ game (!0): chạy tween cột + satisfaction từng card rồi update stage.
  // unused: GameManager chỉ gọi 1 đối số — hai lần !unused luôn true (giữ).
  GameManager.addTickListener(function(elapsedMs,
    unused) { if (!unused && activeTweens && 0 < activeTweens.length && !unused) { for (var i = 0; i < activeTweens.length; i++) activeTweens[i].tick(elapsedMs, !1); for (i = 0; i < cards.length; i++) updateSatisfaction(cards[i].console, elapsedMs), cards[i].stage.update() } }, !0)
})();
