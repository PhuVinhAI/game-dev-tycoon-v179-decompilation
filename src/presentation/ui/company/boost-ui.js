/**
 * Boost UI — nút boost tròn đè lên từng nhân vật trên canvas:
 * - rebuild khi load game (qua UI._resetCallbacks).
 * - Mỗi tick: cập nhật vòng tròn tiến độ hồi boost + màu theo cấp boost
 *   (boostLevel 1-5, bảng màu BOOST_COLORS) qua overlay.boostVisual.
 * - Click: kích hoạt boost khi hồi đầy hoặc còn cấp boost dự trữ.
 */
(function() {
  UI._resetBoostUI = function() { rebuildBoostButtons() };
  UI._resetCallbacks.push(UI._resetBoostUI);
  var boostButtons = [],
    rebuildBoostButtons = function() {
      $(".charBoost").remove();
      boostButtons = [];
      for (var overlays = VisualsManager.characterOverlays, i = 0; i < overlays.length; i++) {
        var overlay = overlays[i];
        if (0 != overlay.character.maxBoostLevel) {
          var button = createBoostButton(overlay.x, overlay.y);
          overlay.boostButton = button;
          (function(character, boostButton) {
            boostButton.clickExcl(function() {
              if (!character.onFire && 1 === character.boostRechargeProgress || 1 <= character.boostLevel) Sound.playSoundOnce("boost", 0.065), character.activateBoost(), boostButton.find(".boostButton").removeClass("enabled"), boostButton.enabled = !1;
              window.event.cancelBubble = !0
            })
          })(overlay.character, button)
        }
      }
    },
    BOOST_COLORS = ["#00698C", "#007CA5", "#008FBF", "#00A2D8", "deepskyBlue"];
  GameManager.addTickListener(function(unusedTick) {
    var overlays = VisualsManager.characterOverlays;
    if (overlays)
      for (var i = 0; i < overlays.length; i++) {
        var overlay = overlays[i],
          character = overlay.character,
          button = overlay.boostButton;
        if (button) {
          var progress = 0,
            level = character.boostLevel;
          character.onFire ? progress = character.boostRechargeProgress : (progress = character.boostRechargeProgress, (1 == progress || 1 <= level) && !button.enabled && (button.find(".boostButton").addClass("enabled"), button.enabled = !0));
          // Đổi màu vòng boost khi cấp boost hoặc trạng thái onFire thay đổi
          if (button.boostLevel !== level || button.onFire !== character.onFire) {
            button.onFire = character.onFire;
            level ? button.levelElement.text("x" + level) : button.levelElement.text("");
            button.boostLevel = level;
            var fgColor, bgColor;
            switch (level) {
              case 1:
                fgColor = BOOST_COLORS[1];
                bgColor = BOOST_COLORS[0]; break;
              case 2:
                fgColor = BOOST_COLORS[2];
                bgColor = BOOST_COLORS[1]; break;
              case 3:
                fgColor = BOOST_COLORS[3];
                bgColor = BOOST_COLORS[2]; break;
              case 4:
                fgColor = BOOST_COLORS[4];
                bgColor = BOOST_COLORS[3]; break;
              case 5:
                // Quirk gốc: case 5 chỉ đọc giá trị, không gán màu — giữ nguyên
                BOOST_COLORS[4];
                BOOST_COLORS[4]; break;
              default:
                fgColor = BOOST_COLORS[0], bgColor = "transparent" } overlay.boostVisual.fgColor = fgColor;
            overlay.boostVisual.bgColor = bgColor;
            overlay.boostVisual.invalidate()
          }
          button.boostValue != progress && (overlay.boostVisual.updateValue(360 * progress), overlay.boostVisual.invalidate())
        }
      }
  }, !0);
  // Tạo nút boost HTML đặt đè lên vị trí nhân vật (tọa độ canvas → màn hình)
  var createBoostButton = function(x, y) {
    var button = $("#boostButtonTemplate").clone();
    button[0].id = void 0;
    var lowResOffset = GameFlags.IS_LOW_RES ? -3 : 0;
    button.css({
      position: "absolute",
      top: y + VisualsManager.toScreenCoordinates(-3,
        CanvasManager.globalScale) + "px",
      left: x + VisualsManager.toScreenCoordinates(159 + lowResOffset, CanvasManager.globalScale) + "px"
    });
    button.addClass("charBoost");
    button.levelElement = button.find(".boostMultiplier");
    $("#canvasContainer").append(button);
    boostButtons.push(button);
    return button
  }
})();
