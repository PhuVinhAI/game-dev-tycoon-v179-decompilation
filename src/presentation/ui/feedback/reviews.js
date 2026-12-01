/**
 * presentation/ui/feedback/reviews.js — Cửa sổ hiển thị review khi phát hành game.
 * Không định nghĩa global mới — gắn UI.showReviewWindow.
 * Hiệu ứng: tiêu đề + nội dung gõ chữ (typewrite), điểm số "nhảy" ngẫu nhiên ~45 bước
 * trước khi chốt, sao hiện dần kèm âm thanh; click trong lúc chạy sẽ tăng tốc (x1 -> x3).
 * Tween (createjs.Tween) không chạy theo Ticker mặc định mà được tick thủ công qua
 * GameManager.addTickListener — listener đồng bộ thuộc tính (text/scale/opacity/margin) vào CSS.
 * Quirk gốc: css("opactity", 0) — typo "opactity" nên lệnh vô tác dụng — giữ nguyên.
 */

import { UI } from "../init.js";
import { Sound } from "../../../core/sound.js";
import { GameManager } from "../../../core/game-manager.js";
import { Localization } from "../../../core/localization.js";

(function () {
  let renderReviews,
    animateReviewItem,
    animateScoreCounter,
    finishReviewAnimations,
    renderReviewItemImmediately,
    clearReviewAnimationState,
    tickSpeedMultiplier,
    accelerateAnimations,
    activeTweens,
    animatedElements;

  // Mở cửa sổ review cho notification tương ứng; onClosed chạy khi người chơi bấm OK.
  UI.showReviewWindow = function (notification, onClosed) {
    const windowElement = $("#reviewWindow");
    windowElement.find("#reviewAnimationContainer").empty();
    windowElement
      .find(".skipButton")
      .hide()
      .clickExclOnce(function () {
        Sound.click();
        finishReviewAnimations();
      });
    windowElement
      .find(".okButton")
      .hide()
      .clickExclOnce(function () {
        clearReviewAnimationState();
        UI.closeModal(onClosed);
      });
    UI.showModalContent("#reviewWindow", {
      disableCheckForNotifications: true,
      onOpen: function () {
        renderReviews();
      },
      onClose: function () {
        GameManager.company.activeNotifications.remove(notification);
      },
    });
  };
  // Dựng các dòng review cho game mới nhất + chạy hiệu ứng; chạy xong hết mới hiện nút OK.
  ((renderReviews = function () {
    let modalData, animationContainer, latestGame, itemTemplate, delayAccum, titleTween, i;

    activeTweens = [];
    animatedElements = [];
    // delayAccum: ban đầu giữ chuỗi tiêu đề, sau đó thành tổng delay ms (tái sử dụng biến — quirk gốc)
    for (
      modalData = $(".simplemodal-data"),
        animationContainer = modalData.find("#reviewAnimationContainer"),
        latestGame = GameManager.company.gameLog.last(),
        itemTemplate = $("#reviewItemTemplate"),
        delayAccum = "Reviews for {0}".localize().format(latestGame.title),
        titleTween = modalData
          .find(".windowTitle")
          .text(delayAccum)
          .typewrite({
            type: "return-tween",
            delay: 20,
            soundLoop: "notificationTyping",
            volume: 0.12,
          }),
        delayAccum = 20 * delayAccum.length,
        i = 0;
      i < latestGame.reviews.length;
      i++
    ) {
      let itemElement = itemTemplate.clone(),
        review = latestGame.reviews[i];
      itemElement.removeAttr("id");
      itemElement.scoreElement = itemElement.find(".score").css("opacity", 0);
      itemElement.find(".score .stars").css("opacity", 0);
      itemElement.find(".score .award").css("opacity", 0);
      itemElement.scoreContainer = itemElement.find(".scoreContainer");
      itemElement.textElement = itemElement.find(".text").css("opacity", 0);
      itemElement.reviewerElement = itemElement.find(".reviewer").css("opacity", 0);
      itemElement[0].reviewData = review;
      Localization.isRTLLanguage()
        ? itemElement.css({ right: 60, top: 20 + 120 * i })
        : itemElement.css({ left: 60, top: 20 + 120 * i });
      animationContainer.append(itemElement);
      delayAccum += animateReviewItem(itemElement, review, delayAccum);
    }
    modalData.find(".skipButton").show();
    tickSpeedMultiplier = 1;
    $(window).on("click", accelerateAnimations);
    titleTween.wait(delayAccum).call(function () {
      clearReviewAnimationState();
      modalData.find(".skipButton").hide();
      modalData.find(".okButton").slideDown();
    });
    activeTweens.push(titleTween);
  }),
    // Chạy chuỗi hiệu ứng cho 1 dòng review (điểm, sao, nội dung, tên reviewer).
    // startDelay = delay tích luỹ từ các dòng trước; trả về thời lượng (ms) của dòng này.
    (animateReviewItem = function (item, review, startDelay) {
      let fullStars, halfStars, fullStarCount, starIndex, starElement, starTween;

      const isRTL = Localization.isRTLLanguage(),
        itemTweens = [],
        itemTween = createjs.Tween.get(item).wait(startDelay);
      item.scoreElement.opacity = 0;
      isRTL
        ? (item.find(".award").attr("src", "images/misc/icon_starlarge_rtl.png"),
          item.find(".star.full").attr("src", "images/misc/icon_starfull_rtl.png"),
          item.find(".star.half").attr("src", "images/misc/icon_starhalf_rtl.png"),
          (item.scoreContainer.marginRight = 0))
        : (item.scoreContainer.marginLeft = 0);
      item.find(".starsEmpty").hide();
      let scoreFadeTween = createjs.Tween.get(item.scoreElement).wait(startDelay).to({ opacity: 1 }),
        containerSlideTween;
      containerSlideTween = isRTL
        ? createjs.Tween.get(item.scoreContainer)
            .wait(startDelay)
            .to({ marginRight: Math.floor(80 * Math.random()) }, 7e3)
        : createjs.Tween.get(item.scoreContainer)
            .wait(startDelay)
            .to({ marginLeft: Math.floor(80 * Math.random()) }, 7e3);
      // elapsed: thời lượng tích luỹ bên trong dòng này (bắt đầu = thời gian nhảy số điểm)
      let elapsed = animateScoreCounter(item.scoreElement, review.score, itemTween);
      itemTweens.addRange([itemTween, scoreFadeTween, containerSlideTween]);
      // Điểm >= 8: in đậm điểm số và nội dung
      itemTween.call(function () {
        8 <= review.score &&
          (item.find(".score").css("font-weight", 500), item.find(".text").css("font-weight", 600));
      });
      let starsEmptyShown = false,
        starSounds = ["star-m3", "star-m2", "star", "star-p2", "star-p3"];
      item.find(".star").css({ opacity: 0 });
      // Sao đầy = score/2 (làm tròn xuống), mỗi sao cách nhau 150ms, kêu 1 nốt ngẫu nhiên
      for (
        fullStars = item.find(".star.full").css({ opacity: 0 }).hide(),
          halfStars = item.find(".star.half").css({ opacity: 0 }).hide(),
          fullStarCount = Math.floor(review.score / 2),
          starIndex = 0;
        starIndex < fullStarCount;
        starIndex++
      ) {
        starElement = $(fullStars[starIndex]);
        starElement.show();
        starTween = createjs.Tween.get(starElement)
          .to({ opacity: 0, scale: 1 })
          .wait(elapsed + startDelay + 150 * starIndex)
          .call(function () {
            starsEmptyShown || (item.find(".starsEmpty").show(), (starsEmptyShown = true));
          })
          .to({ opacity: 1 })
          .to({ scale: 1.5 }, 150)
          .call(function () {
            Sound.playSoundOnce(starSounds.pickRandom(), 0.2);
          })
          .to({ scale: 1 }, 150);
        animatedElements.push(starElement);
        itemTweens.push(starTween);
      }
      // Điểm lẻ (và <= 10): thêm nửa sao — tái sử dụng biến starElement/starTween của vòng lặp trên
      0 != review.score % 2 &&
        10 >= review.score &&
        ((starElement = $(halfStars[fullStarCount])),
        starElement.show(),
        (starTween = createjs.Tween.get(starElement)
          .to({ opacity: 0, scale: 1 })
          .wait(elapsed + startDelay + 150 * starIndex)
          .call(function () {
            starsEmptyShown || (item.find(".starsEmpty").show(), (starsEmptyShown = true));
          })
          .to({ opacity: 1 })
          .to({ scale: 1.5 }, 150)
          .call(function () {
            Sound.playSoundOnce(starSounds.pickRandom(), 0.18);
          })
          .to({ scale: 1 }, 150)),
        animatedElements.push(starElement),
        itemTweens.push(starTween));
      // Điểm 10+ (perfect): hiện huy hiệu award sau khi đủ sao
      let awardElement = item.find(".award").css("opacity", 0),
        awardTween;
      10 <= review.score &&
        ((awardTween = createjs.Tween.get(awardElement)
          .wait(elapsed + startDelay + 150 * fullStarCount + 20)
          .to({ opacity: 1 })),
        animatedElements.push(awardElement),
        itemTweens.push(awardTween));
      elapsed += 150 * fullStarCount + 20;
      // Nội dung review: giảm dần cỡ chữ đến khi cao <= 70px (hoặc chạm 10pt)
      const textEl = item.textElement;
      isRTL ? (textEl.marginRight = 10) : (textEl.marginLeft = 10);
      textEl.opacity = 0;
      textEl.text(review.message);
      let fontSize = 19,
        measuredHeight = 40;
      do ((fontSize -= 1), (measuredHeight = UI.getMeasuredHeight(review.message, fontSize, 500)));
      while (70 < measuredHeight && 9 < fontSize);
      44 < measuredHeight &&
        (textEl.css("transform", "translate(0px,20px)"),
        item.reviewerElement.css("transform", "translate(0px,10px)"));
      textEl.css("font-size", fontSize + "pt");
      textEl.css("opactity", 0); // quirk gốc: typo "opactity" — vô tác dụng
      const textDuration = Math.max(20 * review.message.length, 400),
        textTypeTween = textEl.typewrite({
          delay: 20,
          wait: startDelay + elapsed - 400,
          type: "return-tween",
          soundLoop: "notificationTyping",
          volume: 0.12,
        }),
        textSlideTween = isRTL
          ? createjs.Tween.get(textEl)
              .wait(startDelay + elapsed - 400)
              .to({ marginRight: 40, opacity: 1 }, 400, createjs.Ease.sineOut)
          : createjs.Tween.get(textEl)
              .wait(startDelay + elapsed - 400)
              .to({ marginLeft: 40, opacity: 1 }, 400, createjs.Ease.sineOut);
      elapsed += textDuration;
      itemTweens.addRange([textTypeTween, textSlideTween]);
      animatedElements.push(textEl);
      elapsed += 500;
      // Tên người review ("... <tên>") trượt vào + gõ chữ
      const reviewerEl = item.reviewerElement;
      isRTL ? (reviewerEl.marginLeft = 30) : (reviewerEl.marginRight = 30);
      reviewerEl.opacity = 0;
      const reviewerText = "... {0}".format(review.reviewerName);
      reviewerEl.text(reviewerText);
      reviewerEl.css("opactity", 0); // quirk gốc: typo "opactity" — vô tác dụng
      const reviewerDuration = Math.max(20 * reviewerText.length, 400),
        reviewerTypeTween = reviewerEl.typewrite({
          delay: 20,
          wait: startDelay + elapsed - 400,
          type: "return-tween",
          soundLoop: "notificationTyping",
          volume: 0.12,
        }),
        reviewerSlideTween = isRTL
          ? createjs.Tween.get(reviewerEl)
              .wait(startDelay + elapsed - 400)
              .to({ marginLeft: -30, opacity: 1 }, 400, createjs.Ease.sineOut)
          : createjs.Tween.get(reviewerEl)
              .wait(startDelay + elapsed - 400)
              .to({ marginRight: -30, opacity: 1 }, 400, createjs.Ease.sineOut);
      elapsed += reviewerDuration;
      itemTweens.addRange([reviewerTypeTween, reviewerSlideTween]);
      animatedElements.push(reviewerEl);
      activeTweens.addRange(itemTweens);
      animatedElements.push(item.scoreElement.show());
      animatedElements.push(item.scoreContainer);
      // Khi dòng này chạy xong: gỡ tween + score element khỏi danh sách tick cho nhẹ vòng lặp
      reviewerSlideTween.wait(textDuration + reviewerDuration).call(function () {
        for (let i = 0; i < itemTweens.length; i++)
          -1 != activeTweens.indexOf(itemTweens[i]) && activeTweens.remove(itemTweens[i]);
        -1 != animatedElements.indexOf(item.scoreElement) && animatedElements.remove(item.scoreElement);
      });
      return elapsed;
    }),
    // Hiệu ứng "nhảy số" của điểm: 45 bước nối vào tween, điểm dao động ngẫu nhiên quanh
    // điểm thật rồi chốt ở bước cuối. Trả về tổng thời gian các bước (+300ms đệm).
    // Guard gameId: đổi/reload game giữa chừng thì các bước còn lại không cập nhật nữa.
    (animateScoreCounter = function (scoreElement, finalScore, tween) {
      let totalDelay, gameIdAtStart, i;

      for (totalDelay = 0, gameIdAtStart = GameManager.gameId, i = 0; 45 > i; i++)
        (function (step, element) {
          totalDelay += (step / 4) * 20;
          tween = tween.wait((step / 4) * 20).call(function () {
            if (gameIdAtStart == GameManager.gameId) {
              // displayScore: ban đầu là tỉ lệ tiến độ (0..1), sau thành điểm hiển thị (tái sử dụng biến — quirk gốc)
              let displayScore;
              displayScore = (step + 1) / 45;
              1 == displayScore
                ? (displayScore = finalScore)
                : ((displayScore =
                    finalScore + 9 * Math.random() * (1 - displayScore) * Math.randomSign()),
                  (displayScore = Math.floor(displayScore).clamp(1, 10)));
              element.textValue != displayScore && Sound.playSoundOnce("reviewTack", 0.15);
              element.textValue = displayScore;
            }
          });
        })(i, scoreElement);
      return (totalDelay += 300);
    }),
    (finishReviewAnimations = function () {
      const modalData = $(".simplemodal-data"),
        latestGame = GameManager.company.gameLog.last();
      clearReviewAnimationState();
      modalData.find(".windowTitle").text("Reviews for {0}".localize().format(latestGame.title));
      modalData
        .find("#reviewAnimationContainer")
        .find(".reviewItem")
        .each(function (index) {
          const review = this.reviewData || latestGame.reviews[index];
          review && renderReviewItemImmediately($(this), review);
        });
      modalData.find(".skipButton").hide();
      modalData.find(".okButton").slideDown("fast");
    }),
    (renderReviewItemImmediately = function (item, review) {
      let isRTL = Localization.isRTLLanguage(),
        scoreElement = item.find(".score"),
        scoreContainer = item.find(".scoreContainer"),
        textEl = item.find(".text"),
        reviewerEl = item.find(".reviewer"),
        fullStars = item.find(".star.full"),
        halfStars = item.find(".star.half"),
        fullStarCount = Math.min(fullStars.length, Math.floor(review.score / 2)),
        fontSize = 19,
        measuredHeight = 40,
        i;
      isRTL &&
        (item.find(".award").attr("src", "images/misc/icon_starlarge_rtl.png"),
        fullStars.attr("src", "images/misc/icon_starfull_rtl.png"),
        halfStars.attr("src", "images/misc/icon_starhalf_rtl.png"));
      scoreElement.text(review.score).css({ opacity: 1 });
      scoreContainer.css({ "margin-left": 0, "margin-right": 0 });
      8 <= review.score && (scoreElement.css("font-weight", 500), textEl.css("font-weight", 600));
      item.find(".starsEmpty").show();
      for (i = 0; i < fullStars.length; i++)
        i < fullStarCount
          ? $(fullStars[i]).show().css({ opacity: 1, transform: "scale(1)" })
          : $(fullStars[i]).hide().css({ opacity: 0, transform: "scale(1)" });
      for (i = 0; i < halfStars.length; i++)
        $(halfStars[i]).hide().css({ opacity: 0, transform: "scale(1)" });
      0 != review.score % 2 &&
        10 >= review.score &&
        $(halfStars[fullStarCount]).show().css({ opacity: 1, transform: "scale(1)" });
      10 <= review.score
        ? item.find(".award").show().css("opacity", 1)
        : item.find(".award").hide().css("opacity", 0);
      do ((fontSize -= 1), (measuredHeight = UI.getMeasuredHeight(review.message, fontSize, 500)));
      while (70 < measuredHeight && 9 < fontSize);
      textEl.text(review.message).css({ "font-size": fontSize + "pt", opacity: 1 });
      44 < measuredHeight
        ? (textEl.css("transform", "translate(0px,20px)"),
          reviewerEl.css("transform", "translate(0px,10px)"))
        : (textEl.css("transform", ""), reviewerEl.css("transform", ""));
      isRTL ? textEl.css("margin-right", 40) : textEl.css("margin-left", 40);
      reviewerEl.text("... {0}".format(review.reviewerName)).css("opacity", 1);
      isRTL ? reviewerEl.css("margin-left", -30) : reviewerEl.css("margin-right", -30);
    }),
    (clearReviewAnimationState = function () {
      $(window).off("click", accelerateAnimations);
      Sound.stopSound("notificationTyping");
      activeTweens = [];
      animatedElements = [];
      tickSpeedMultiplier = 1;
    }),
    (tickSpeedMultiplier = 1),
    // Mỗi click trong lúc animation chạy: +0.5 tốc độ (kẹp trong [1, 3])
    (accelerateAnimations = function () {
      tickSpeedMultiplier = (tickSpeedMultiplier + 0.5).clamp(1, 3);
    }),
    (activeTweens = []),
    (animatedElements = []));
  // Tick thủ công: áp thuộc tính tween vào DOM (chỉ khi giá trị đổi) rồi tick các tween
  GameManager.addTickListener(function (deltaMs) {
    let i;

    if (0 != activeTweens.length || 0 != animatedElements.length) {
      for (i = 0; i < animatedElements.length; i++) {
        let element = animatedElements[i];
        element.textValue != element.currentText &&
          (element.text(element.textValue), (element.currentText = element.textValue));
        element.scale != element.currentScale &&
          (element.css("transform", "scale({0})".format(element.scale)),
          (element.currentScale = element.scale));
        element.opacity != element.currentOpacity &&
          (element.css("opacity", element.opacity), (element.currentOpacity = element.opacity));
        element.marginLeft != element.currentMarginLeft &&
          (element.css("margin-left", element.marginLeft),
          (element.currentMarginLeft = element.marginLeft));
        element.marginRight != element.currentMarginRight &&
          (element.css("margin-right", element.marginRight),
          (element.currentMarginRight = element.marginRight));
      }
      for (i = 0; i < activeTweens.length; i++) activeTweens[i].tick(deltaMs * tickSpeedMultiplier);
    }
  }, false);
})();
