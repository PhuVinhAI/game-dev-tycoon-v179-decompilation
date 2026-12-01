import { htmlSmallDec } from "./format.js";

export function applyReviewCircle(
  container,
  score,
  skipAnimation,
  gradientColors,
  maxScore,
  updateOnProgress
) {
  if (skipAnimation == null) {
    skipAnimation = false;
  }
  if (gradientColors == null) {
    gradientColors = ["#ed1c24", "#f7941d"];
  }
  if (maxScore == null) {
    maxScore = 10;
  }

  let decimals = 2;
  if (maxScore == 100) {
    decimals = 0;
  }

  let displayText = null;
  let useFancyCircle = false;
  if (score == null) {
    skipAnimation = true;
    score = 0;
    displayText = "?";
  }

  if (maxScore < score) {
    displayText = htmlSmallDec(score, decimals);
    score = 10;
    useFancyCircle = true;
  }

  const outerSize = container.find(".tagReviewCircleOuter").width();
  const scoreElement = container.find(".tagReviewRatingNum");

  function showFancyCircle() {
    if (!useFancyCircle) {
      return;
    }
    gradientColors = ["#d81b60", "#ab47bc", "#536dfe", "#00e5ff", "#00e676"];
    container.find(".tagReviewRating").append('<div class="tm-review-fancy"></div>');
    container.find(".tm-review-fancy").circleProgress({
      value: score / maxScore,
      animation: false,
      size: outerSize * 0.8,
      thickness: outerSize * 0.12,
      startAngle: Math.PI / 2,
      emptyFill: "rgba(0,0,0,0)",
      fill: { gradient: gradientColors, gradientAngle: Math.PI / 4 },
    });
    if (skipAnimation) {
      container.find(".tm-review-fancy").css("-webkit-transition", "none");
    }
    setTimeout(function () {
      container.find(".tm-review-fancy").css("-webkit-transform", "scale(1.02)");
    }, 0);
  }

  scoreElement.css("font-size", outerSize * 0.018 + "rem");
  if (skipAnimation || updateOnProgress) {
    scoreElement.html(displayText != null ? displayText : htmlSmallDec(score, decimals));
  }

  const progressWidget = container
    .find(".tagReviewRating")
    .circleProgress({
      value: score / maxScore,
      size: outerSize * 0.8,
      thickness: outerSize * 0.12,
      startAngle: Math.PI / 2,
      animation: skipAnimation ? null : { duration: 800 },
      emptyFill: "rgba(0,0,0,0)",
      fill: { gradient: gradientColors, gradientAngle: Math.PI / 4 },
    })
    .on("circle-animation-progress", function (event, animation, progress) {
      if (!updateOnProgress) {
        scoreElement.html(htmlSmallDec(progress * maxScore, decimals));
      }
    })
    .on("circle-animation-end", function () {
      showFancyCircle();
    });

  if (skipAnimation) {
    showFancyCircle();
  }

  return progressWidget;
}

export function generateReviewCircle(container, size, score, skipAnimation, gradientColors, maxScore) {
  container
    .empty()
    .append(
      '<div class="tagReviewCircleOuter" style="width:' +
        size +
        "px;height:" +
        size +
        'px;"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div> </div> </div>'
    );
  return applyReviewCircle(container, score, skipAnimation, gradientColors, maxScore);
}
