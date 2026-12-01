$(function () {
  const reviewWindowHtml = (
    '<div id="tagReviewWindow">' +
    '<div class="tagReviewSideContainer windowBorder"><div class="tagSideTitleBox windowTitle">{0}</div>' +
    '<div class="tagReviewAverageScore"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div> <div class="tagReviewRating"></div> </div> </div> </div> ' +
    '<div class="tagReviewContinueButton btn-tm-action btn-tm-action-success">{1}</div> </div>' +
    '<div class="tagReviewMainContainer windowBorder"><div class="tagVR"></div><div class="tagVR"></div><div class="tagVR"></div> ' +
    '<div class="tagReviewGameTitle windowTitle"><span></span></div>' +
    '<button type="button" class="tagReviewSkipButton btn-tm-action btn-tm-action-light tag-glyph-action tag-glyph-skip">{2}</button><div class="tagReviewsContainer">  ' +
    '<div class="tagReviewItem tagReview1"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div> <div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div> </div>' +
    '<div class="tagVR" style="margin-left: 225.4px;"></div> ' +
    '<div class="tagReviewItem tagReview2"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div> </div> ' +
    '<div class="tagVR" style="margin-left: 450.8px;"></div> ' +
    '<div class="tagReviewItem tagReview3"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"><div class="tagReviewRatingNum">0</div> <div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div> </div> ' +
    '<div class="tagVR" style="margin-left: 675.8px;"></div> ' +
    '<div class="tagReviewItem tagReview4"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"><div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div></div></div></div></div>'
  ).format("Overall Score".localize(), "Continue".localize(), "Skip".localize());

  $("#reviewWindow").html(reviewWindowHtml);

  $("#reviewWindow").removeAttr("class");
  $("#reviewItemTemplate").html(
    '<div id="tagReviewItemTemplate" class="tagReviewItem"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"> <div class="score tagReviewRatingNum">0</div> <div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div></div>'
  );
  $("#reviewItemTemplate").removeAttr("class");

  const reviewAnimator = {
    reviewSpeedModifier: 1,
    generation: 0,
  };

  function stopReviewAnimation(reviewWindow) {
    reviewAnimator.generation++;
    reviewWindow
      .find(".tagReview, .tagVR, .tagReviewSideContainer, .tagReviewContinueButton")
      .stop(true);
    reviewWindow.find(".tagReviewMsg, .tagReviewReviewer").finishTypewrite();
    reviewWindow.find(".tagReviewRating").off("circle-animation-end");
  }

  UI.showReviewWindow = function (notification, onClosed) {
    const reviewWindow = $("#tagReviewWindow");
    const modalOptions = {
      disableCheckForNotifications: true,
      onOpen: function () {
        reviewAnimator.animateReviews();
      },
      onClose: function () {
        stopReviewAnimation(reviewWindow);
        GameManager.company.activeNotifications.remove(notification);
        TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.reviewWindowClose, {
          company: GameManager.company,
        });
      },
    };

    reviewWindow
      .find(".tagReviewContinueButton")
      .hide()
      .clickExclOnce(function () {
        UI.closeModal(onClosed);
      });
    reviewWindow
      .find(".tagReviewSkipButton")
      .show()
      .clickExclOnce(function () {
        Sound.click();
        stopReviewAnimation(reviewWindow);
        const reviews = GameManager.company.gameLog.last().reviews;
        reviewWindow.find(".tagReview").each(function (index) {
          const review = reviews[index];
          const item = $(this).css({ marginLeft: 0, opacity: 1 }).show();
          applyReviewCircle(item, review.score, true);
          item.find(".tagReviewMsg").text(review.message);
          item.find(".tagReviewReviewer").text("- " + review.reviewerName);
        });
        reviewWindow.find(".tagVR").show();
        reviewWindow.find(".tagReviewSideContainer").css("right", 0).show();
        applyReviewCircle(
          reviewWindow.find(".tagReviewAverageScore"),
          reviews.average(function (review) {
            return review.score;
          }),
          true
        );
        reviewWindow.find(".tagReviewSkipButton").hide();
        reviewWindow.find(".tagReviewContinueButton").show();
      });

    UI.showModalContent("#reviewWindow", modalOptions);
  };

  $(window).on("click", function () {
    if (reviewAnimator.reviewSpeedModifier < 3) {
      reviewAnimator.reviewSpeedModifier = 3;
    }
  });

  reviewAnimator.animateReviewItem = function (selector, review, onComplete) {
    const reviewElement = $("#tagReviewWindow").find(selector);
    const generation = reviewAnimator.generation;

    function animateScoreCounter(reviewItem, finalScore) {
      let elapsed = 0;
      const gameId = GameManager.gameId;
      for (let step = 0; step < 45; step++) {
        (function (stepIndex, item) {
          elapsed += ((stepIndex / 4) * 20) / reviewAnimator.reviewSpeedModifier;
          setTimeout(function () {
            if (gameId != GameManager.gameId || generation !== reviewAnimator.generation) {
              return;
            }
            const progress = (stepIndex + 1) / 45;
            const displayScore =
              progress == 1
                ? finalScore
                : Math.floor(finalScore + 9 * Math.random() * (1 - progress) * Math.randomSign()).clamp(
                    1,
                    10
                  );
            if (parseInt(item.find(".tagReviewRatingNum").text(), 10) != displayScore) {
              Sound.playSoundOnce("reviewTack", 0.15);
            }
            item.find(".tagReviewRatingNum").text(displayScore);
          }, elapsed);
        })(step, reviewItem);
      }
      return elapsed + 300 / reviewAnimator.reviewSpeedModifier;
    }

    const scoreDelay = animateScoreCounter(reviewElement, review.score);
    setTimeout(function () {
      if (generation !== reviewAnimator.generation) return;
      applyReviewCircle(reviewElement, review.score, null, null, null, true).on(
        "circle-animation-end",
        function () {
          if (generation !== reviewAnimator.generation) return;
          reviewElement
            .find(".tagReviewMsg")
            .text(review.message)
            .typewrite({
              delay: 20,
              soundLoop: "notificationTyping",
              volume: 0.12,
              callback: function () {
                if (generation !== reviewAnimator.generation) return;
                reviewElement
                  .find(".tagReviewReviewer")
                  .text("- " + review.reviewerName)
                  .typewrite({
                    delay: 20,
                    wait: 200,
                    soundLoop: "notificationTyping",
                    volume: 0.12,
                    callback: function () {
                      if (onComplete && generation === reviewAnimator.generation) {
                        onComplete();
                      }
                    },
                  });
              },
            });
        }
      );
    }, scoreDelay);
  };

  reviewAnimator.animateAverageScore = function (onComplete) {
    const averageScore = GameManager.company.gameLog.last().reviews.average(function (review) {
      return review.score;
    });
    applyReviewCircle($("#tagReviewWindow").find(".tagReviewAverageScore"), averageScore).on(
      "circle-animation-end",
      function () {
        if (onComplete) {
          onComplete();
        }
      }
    );
  };

  reviewAnimator.animateReviews = function () {
    reviewAnimator.reviewSpeedModifier = 1;
    if (TechTycoon.getDataStore("TAGMod").settings["insta-reviews"]) {
      reviewAnimator.reviewSpeedModifier = 300;
    }

    const reviewWindow = $("#tagReviewWindow");
    const reviews = GameManager.company.gameLog.last().reviews;
    reviewWindow
      .find(".tagReviewGameTitle span")
      .text("Reviews for {0}".localize().format(GameManager.company.gameLog.last().title));
    reviewWindow.find(".tagReviewsContainer").empty();
    reviewWindow.find(".tagVR").hide();
    reviewWindow.find(".tagReviewSideContainer").hide();
    reviewWindow.find(".tagReviewSideContainer").css("right", "250px");

    const review1 = $("#tagReviewItemTemplate").clone();
    const review2 = $("#tagReviewItemTemplate").clone();
    const review3 = $("#tagReviewItemTemplate").clone();
    const review4 = $("#tagReviewItemTemplate").clone();

    review1.attr("style", "margin-left: -120px; opacity: 0; z-index: 10;");
    review2.attr("style", "margin-left: -120px; opacity: 0; z-index: 9;");
    review3.attr("style", "margin-left: -120px; opacity: 0; z-index: 8;");
    review4.attr("style", "margin-left: -120px; opacity: 0; z-index: 7;");

    review1.addClass("tagReview1").addClass("tagReview");
    review2.addClass("tagReview2").addClass("tagReview");
    review3.addClass("tagReview3").addClass("tagReview");
    review4.addClass("tagReview4").addClass("tagReview");

    reviewWindow.find(".tagReviewsContainer").append(review1);
    reviewWindow.find(".tagReviewsContainer").append(review2);
    reviewWindow.find(".tagReviewsContainer").append(review3);
    reviewWindow.find(".tagReviewsContainer").append(review4);
    reviewWindow.find(".tagReview").hide();
    reviewWindow.find(".tagReview1").show();

    reviewWindow
      .find(".tagReview1")
      .animate(
        { marginLeft: "0px", opacity: 1 },
        600 / reviewAnimator.reviewSpeedModifier,
        "ease-in",
        function () {
          reviewWindow.find(".tagVR").eq(0).fadeIn();
          reviewAnimator.animateReviewItem(".tagReview1", reviews[0], function () {
            reviewWindow.find(".tagReview2").show();
            reviewWindow
              .find(".tagReview2")
              .animate(
                { marginLeft: "0px", opacity: 1 },
                600 / reviewAnimator.reviewSpeedModifier,
                "ease-in",
                function () {
                  reviewWindow.find(".tagVR").eq(1).fadeIn();
                  reviewAnimator.animateReviewItem(".tagReview2", reviews[1], function () {
                    reviewWindow.find(".tagReview3").show();
                    reviewWindow
                      .find(".tagReview3")
                      .animate(
                        { marginLeft: "0px", opacity: 1 },
                        600 / reviewAnimator.reviewSpeedModifier,
                        "ease-in",
                        function () {
                          reviewWindow.find(".tagVR").eq(2).fadeIn();
                          reviewAnimator.animateReviewItem(".tagReview3", reviews[2], function () {
                            reviewWindow.find(".tagReview4").show();
                            reviewWindow
                              .find(".tagReview4")
                              .animate(
                                { marginLeft: "0px", opacity: 1 },
                                600 / reviewAnimator.reviewSpeedModifier,
                                "ease-in",
                                function () {
                                  reviewAnimator.animateReviewItem(
                                    ".tagReview4",
                                    reviews[3],
                                    function () {
                                      reviewWindow.find(".tagReviewSideContainer").show();
                                      reviewWindow
                                        .find(".tagReviewSideContainer")
                                        .animate(
                                          { right: "0px" },
                                          600 / reviewAnimator.reviewSpeedModifier,
                                          function () {
                                            reviewAnimator.animateAverageScore(function () {
                                              reviewWindow.find(".tagReviewSkipButton").hide();
                                              reviewWindow.find(".tagReviewContinueButton").fadeIn();
                                            });
                                          }
                                        );
                                    }
                                  );
                                }
                              );
                          });
                        }
                      );
                  });
                }
              );
          });
        }
      );
  };
});
