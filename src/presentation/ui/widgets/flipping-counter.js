/**
 * FlippingCounter — bộ đếm số kiểu "lật bảng" sân bay (CreateJS) dùng cho
 * màn hình doanh số. Mỗi chữ số (FlippingNumber) gồm nửa trên + nửa dưới,
 * lật lần lượt qua các số trung gian tới số đích (kèm tiếng "flipflap");
 * FlippingBox ghép nhiều chữ số và pad số 0 ở đầu.
 * Ảnh 0-9 + panel nạp một lần qua init().
 */

import { Logger } from "../../../core/logger.js";
import { Sound } from "../../../core/sound.js";
import { publishRuntime } from "../../../runtime/compatibility.js";

let FlippingCounter = {};
(function () {
  let errorShown, handleImageError;

  const counter = FlippingCounter;
  counter.panel;
  counter.img0 = new Image();
  counter.img1 = new Image();
  counter.img2 = new Image();
  counter.img3 = new Image();
  counter.img4 = new Image();
  counter.img5 = new Image();
  counter.img6 = new Image();
  counter.img7 = new Image();
  counter.img8 = new Image();
  counter.img9 = new Image();
  counter.img10 = new Image();
  counter._activeUITweens;
  counter.loaderImageAmount = 10;
  counter.numberBitmapsArr = [];
  counter.rectUp = new createjs.Rectangle(0, 0, 104, 91);
  counter.rectDown = new createjs.Rectangle(0, 91, 104, 91);
  counter.getAllImages = function () {
    return "./images/superb/counter/0.png ./images/superb/counter/1.png ./images/superb/counter/2.png ./images/superb/counter/3.png ./images/superb/counter/4.png ./images/superb/counter/5.png ./images/superb/counter/6.png ./images/superb/counter/7.png ./images/superb/counter/8.png ./images/superb/counter/9.png ./images/superb/counter/panel.png".split(
      " "
    );
  };
  let initialized;
  // Nạp 11 ảnh (0-9 + panel) một lần duy nhất
  counter.init = function () {
    initialized ||
      ((initialized = true),
      (this.img0.onload = this.handleImageLoad),
      (this.img1.onload = this.handleImageLoad),
      (this.img2.onload = this.handleImageLoad),
      (this.img3.onload = this.handleImageLoad),
      (this.img4.onload = this.handleImageLoad),
      (this.img5.onload = this.handleImageLoad),
      (this.img6.onload = this.handleImageLoad),
      (this.img7.onload = this.handleImageLoad),
      (this.img8.onload = this.handleImageLoad),
      (this.img9.onload = this.handleImageLoad),
      (this.img10.onload = this.handleImageLoad),
      (this.img0.onerror = handleImageError),
      (this.img1.onerror = handleImageError),
      (this.img2.onerror = handleImageError),
      (this.img3.onerror = handleImageError),
      (this.img4.onerror = handleImageError),
      (this.img5.onerror = handleImageError),
      (this.img6.onerror = handleImageError),
      (this.img7.onerror = handleImageError),
      (this.img8.onerror = handleImageError),
      (this.img9.onerror = handleImageError),
      (this.img10.onerror = handleImageError),
      (this.img0.src = "./images/superb/counter/0.png"),
      (this.img1.src = "./images/superb/counter/1.png"),
      (this.img2.src = "./images/superb/counter/2.png"),
      (this.img3.src = "./images/superb/counter/3.png"),
      (this.img4.src = "./images/superb/counter/4.png"),
      (this.img5.src = "./images/superb/counter/5.png"),
      (this.img6.src = "./images/superb/counter/6.png"),
      (this.img7.src = "./images/superb/counter/7.png"),
      (this.img8.src = "./images/superb/counter/8.png"),
      (this.img9.src = "./images/superb/counter/9.png"),
      (this.img10.src = "./images/superb/counter/panel.png"));
  };
  ((errorShown = false),
    (handleImageError = function (event) {
      errorShown ||
        (Logger.LogError(
          "A 'Flipping Counter' image has incorrectly loaded, please restart or reinstall the game."
        ),
        (errorShown = true));
    }));
  // Đủ 10 ảnh số: dựng cặp bitmap up/down cho từng chữ số + panel nền
  counter.handleImageLoad = function (event) {
    counter.loaderImageAmount--;
    if (0 == counter.loaderImageAmount) {
      for (let digit = 0; 10 > digit; digit++)
        ((counter.numberBitmapsArr[digit] = []),
          (counter.numberBitmapsArr[digit].up = new createjs.Bitmap(counter["img" + digit])),
          (counter.numberBitmapsArr[digit].down = new createjs.Bitmap(counter["img" + digit])));
      counter.panel = new createjs.Bitmap(counter.img10);
    }
  };
  // Dãy digitCount chữ số, cách nhau spacing px; fill() pad "0" vào đầu
  counter.FlippingBox = function (digitCount, spacing) {
    this.container = new createjs.Container();
    let digits = [],
      getChars = function (value) {
        const chars = String(value).split("").splice(0, digitCount);
        const padCount = digitCount - chars.length;
        if (0 < padCount) for (let i = 0; i < padCount; i++) chars.splice(0, 0, "0");
        return chars;
      },
      addDigit = function (box, value, index) {
        const digit = new counter.FlippingNumber(value);
        digit.init();
        digit.container.x = index * (counter.rectUp.width + spacing);
        box.container.addChild(digit.container);
        digits.push(digit);
      };
    this.init = function () {
      for (let i = 0; i < digitCount; i++) addDigit(this, 0, i);
    };
    this.fill = function (value) {
      for (let chars = getChars(value), i = 0; i < digits.length; i++)
        digits[i].setNumber(false == counter.is_int(chars[i]) ? 0 : chars[i]);
    };
    this.fillInstant = function (value) {
      const chars = getChars(value);
      this.container.removeAllChildren();
      digits = [];
      for (let i = 0; i < digitCount; i++)
        addDigit(this, false == counter.is_int(chars[i]) ? 0 : parseInt(chars[i], 10), i);
    };
  };
  counter.is_int = function (value) {
    return parseFloat(value) != parseInt(value) || isNaN(value) ? false : true;
  };
  // Một chữ số lật: giữ 2 nửa hiện tại (upperBitmap/lowerBitmap), khi đổi số
  // lật qua từng số trung gian trong queue; setNumber gọi giữa chừng thì
  // dồn vào pendingFinal xử lý sau khi lật xong
  counter.FlippingNumber = function (initialDigit) {
    let upperBitmap, lowerBitmap, nextUpper, nextLower, targetDigit, isFlipping, queue, pendingFinal;

    // Nửa dưới của số mới bung từ scaleY 0 → 1 (kèm tiếng lật)
    function showLowerHalf() {
      nextLower = counter.numberBitmapsArr[targetDigit].down.clone();
      nextLower.sourceRect = counter.rectDown;
      nextLower.scaleY = 0;
      nextLower.y = 91;
      this.container.addChild(nextLower);
      Sound.playSoundOnce("flipflap", 0.5);
      0 == queue.length && 0 == pendingFinal.length
        ? counter._activeUITweens.push(
            createjs.Tween.get(nextLower)
              .to({ scaleX: 1, scaleY: 1 }, this.speedUltimateDown, createjs.Ease.backOut)
              .call(finishFlip, null, this)
          )
        : counter._activeUITweens.push(
            createjs.Tween.get(nextLower)
              .to({ scaleX: 1, scaleY: 1 }, this.speedDown, createjs.Ease.lineer)
              .call(finishFlip, null, this)
          );
    }

    // Kết thúc một nhịp lật: thay 2 nửa cũ, lật tiếp queue hoặc xử lý số chờ
    function finishFlip() {
      this.container.removeChild(upperBitmap);
      this.container.removeChild(lowerBitmap);
      upperBitmap = nextUpper;
      lowerBitmap = nextLower;
      this.currentLetter = targetDigit;
      0 < queue.length
        ? (this.shiftAt(queue[0]), queue.splice(0, 1))
        : ((isFlipping = false),
          0 < pendingFinal.length &&
            (console.log(pendingFinal[pendingFinal.length - 1], pendingFinal),
            this.setNumber(pendingFinal[pendingFinal.length - 1]),
            (pendingFinal = [])));
    }
    this.container = new createjs.Container();
    this.currentLetter = initialDigit;
    this.speedDown = this.speedUp = 100;
    this.speedUltimateUp = 250;
    this.speedUltimateDown = 500;
    ((upperBitmap = counter.numberBitmapsArr[this.currentLetter].up.clone()),
      (lowerBitmap = counter.numberBitmapsArr[this.currentLetter].down.clone()),
      (isFlipping = false),
      (queue = []),
      (pendingFinal = []));
    this.init = function () {
      upperBitmap.sourceRect = counter.rectUp;
      upperBitmap.regY = upperBitmap.y = 91;
      lowerBitmap.sourceRect = counter.rectDown;
      lowerBitmap.y = 91;
      this.container.addChild(upperBitmap);
      this.container.addChild(lowerBitmap);
    };
    // Xếp hàng các số trung gian (cuộn qua 9 → 0 nếu số đích nhỏ hơn) rồi lật
    this.setNumber = function (digit) {
      let next;
      if (false == isFlipping) {
        if (digit != this.currentLetter) {
          isFlipping = true;
          if (digit > this.currentLetter) next = this.currentLetter + 1;
          else {
            for (next = this.currentLetter + 1; 9 >= next; next++) queue.push(next);
            next = 0;
          }
          for (; next <= digit; next++) queue.push(next);
          this.shiftAt(queue[0]);
          queue.splice(0, 1);
        }
      } else pendingFinal.push(digit);
    };
    // Lật nửa trên của số cũ sập xuống rồi gọi showLowerHalf cho số mới
    this.shiftAt = function (digit) {
      targetDigit = digit;
      nextUpper = counter.numberBitmapsArr[targetDigit].up.clone();
      nextUpper.sourceRect = counter.rectUp;
      nextUpper.regY = nextUpper.y = 91;
      this.container.addChild(nextUpper);
      this.container.swapChildren(nextUpper, upperBitmap);
      const speed = 0 == queue.length ? this.speedUltimateUp : this.speedUp;
      counter._activeUITweens.push(
        createjs.Tween.get(upperBitmap)
          .to({ scaleX: 1, scaleY: 0 }, speed, createjs.Ease.lineer)
          .call(showLowerHalf, null, this)
      );
    };
  };
})();

publishRuntime({
  get FlippingCounter() {
    return FlippingCounter;
  },
  set FlippingCounter(value) {
    FlippingCounter = value;
  },
});

export { FlippingCounter };
