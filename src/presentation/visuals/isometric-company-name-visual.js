/**
 * IsometricCompanyNameVisual vẽ tên công ty nghiêng trên tường văn phòng.
 * Global này cố ý implicit như bản gốc. Phụ thuộc createjs, GameManager,
 * VisualsManager và CanvasManager.
 */
IsometricCompanyNameVisual = function() { createjs.Container.apply(this, arguments) };
(function() {
  IsometricCompanyNameVisual.prototype = new createjs.Container;
  // Vẽ lại tên công ty: useFlatStyle (tường level 2) → 1 lớp xám (HSL 41) alpha 0.8;
  // ngược lại 5 lớp dịch chéo (x+i, y-i) tối dần chèn xuống dưới → hiệu ứng đùn khối.
  // Do-while giảm cỡ chữ từ 54 (bước 2, sàn 10) tới khi đo vừa 600px thiết kế; các lớp
  // thật luôn vẽ "32pt" rồi bù bằng scale = cỡ-tìm-được / 32. Nghiêng skewY 30°.
  IsometricCompanyNameVisual.prototype.updateVisual = function(useFlatStyle) {
    this.removeAllChildren();
    // tmpC: bề rộng tối đa (600 thiết kế) → tỉ lệ scale (cỡ chữ vừa / 32).
    // tmpF: cỡ chữ đang dò → số lớp vẽ (flat 1 / nổi 5).
    // tmpD: chuỗi font → Text đo thử → màu HSL từng lớp → Text từng lớp.
    var companyName = GameManager.company.name,
      tmpC = VisualsManager.toScreenCoordinates(600, CanvasManager.globalScaleIgnoringLowResBackground),
      tmpF = 54;
    do var tmpD = "{0}pt {1}".format(tmpF, "Calibri"),
      tmpD = new createjs.Text(companyName, tmpD, "black"),
      tmpF = tmpF - 2; while (tmpD.getMeasuredWidth() > tmpC && 10 < tmpF);
    // QUIRK: textBaseline = "alphabetical" — giá trị không hợp lệ (chuẩn là "alphabetic") — giữ.
    for (var tmpC = tmpF / 32, tmpF = useFlatStyle ? 1 : 5, i = 0; i < tmpF; i++) tmpD = createjs.Graphics.getHSL(0, 0, 0 == i ? 70 : 60 / i), useFlatStyle && (tmpD = createjs.Graphics.getHSL(0,
      0, 41)), tmpD = new createjs.Text(companyName, "32pt {0}".format("Calibri"), tmpD), tmpD.textAlign = "center", tmpD.textBaseline = "alphabetical", tmpD.x += 1 * i, tmpD.y -= 1 * i, this.addChildAt(tmpD, 0);
    this.skewY = 30;
    this.scaleX = tmpC * CanvasManager.globalScale;
    this.scaleY = tmpC * CanvasManager.globalScale;
    this.alpha = useFlatStyle ? 0.8 : 1
  }
})();
