/* ============================================================
 * UI/WIDGETS — JQUERY TYPEWRITE (plugin máy đánh chữ) + POST-MORTEM REPORT
 * ------------------------------------------------------------
 * File gồm 2 IIFE độc lập:
 *   1) $.fn.typewrite — plugin jQuery hiện chữ kiểu máy đánh chữ (dialog
 *      thông báo, review...). Tách text thành span (LTR: từng ký tự; RTL:
 *      gom cả từ cho chữ liền nét), build chuỗi createjs.Tween hiện dần,
 *      tự tick bằng tick listener REAL-TIME riêng. Hỗ trợ tag điều khiển
 *      nhúng trong text: "[pause:ms]" (ngừng + tắt tiếng gõ) và
 *      "[delay:slow]" (giãn nhịp ×10). Click cửa sổ tăng tốc cộng dồn.
 *   2) UI.showPostMortemComplete + gatherInsights — phân tích hậu phát
 *      hành: gom insight (knowledge combo / trọng số mission / platform /
 *      audience, lời khuyên vận hành, thống kê crack) thành notification
 *      "Game Report" — nằm ở đây vì report dùng tag [pause:500] của plugin.
 *
 * BUG GỐC ghi nhận (xác minh beautified.js 11643 / 11656 / 11668):
 *   - General.getGameSizeDurationFactor(game.gameSize); — lời gọi đứng trơ,
 *     kết quả bị vứt (leftover).
 *   - Bộ đếm "số game đã ra cùng platform + genre" và "cùng platform +
 *     audience": vế thứ 2 so sánh GAME HIỆN TẠI với chính nó
 *     (game.genre.id == genre.id / game.targetAudience == audience, mà
 *     genre/audience được gán từ chính game) → LUÔN ĐÚNG — thực tế đếm mọi
 *     game từng ra trên platform đó, không lọc genre/audience. Bản
 *     topic-audience ngay dưới (beautified 11675) viết đúng scope pastGame.
 * ============================================================ */

import { Sound } from "../../../core/sound.js";
import { GameManager } from "../../../core/game-manager.js";
import { Localization } from "../../../core/localization.js";
import { UI } from "../init.js";
import { Notification, NotificationType } from "../../../domain/models/notification.js";
import { Knowledge } from "../../../domain/simulation/knowledge.js";
import { General } from "../../../domain/simulation/general.js";
import { Missions } from "../../../domain/simulation/missions.js";
import { GameGenre } from "../../../domain/models/game-genre.js";
import { Platforms } from "../../../domain/content/platforms.js";
import { Sales } from "../../../domain/simulation/sales.js";

(function ($) {
  // activeTweens: các tween typewrite đang chạy; speedFactor: hệ số tăng
  // tốc dùng chung (mỗi click +2.5, clamp 1..10; reset 1 mỗi lần gọi plugin).
  // Tick listener REAL-TIME (isGameTime = !1) tự tick tween theo
  // delta × speedFactor — tween KHÔNG nằm trong hệ tick mặc định createjs.
  let activeTweens = [],
    speedFactor;
  const finishTypewriteState = function (target, state, revealText) {
    if (!state || state.finished) return;
    state.finished = true;
    state.timer && clearTimeout(state.timer);
    revealText && state.tween && state.tween.setPaused && state.tween.setPaused(true);
    (revealText || state.removeFromActiveTweens) &&
      -1 != activeTweens.indexOf(state.tween) &&
      activeTweens.remove(state.tween);
    state.onSpeedUpClick && $(window).off("click", state.onSpeedUpClick);
    state.soundLoop && Sound.stopSound(state.soundLoop);
    if (revealText) {
      target.find("span").css({ opacity: 1 });
      target.parent()[0] && target.parent().scrollTop(target.parent()[0].scrollHeight);
    }
    target.removeData("typewriteState");
    state.callback && state.callback();
  };
  GameManager.addTickListener(function (delta) {
    if (0 != activeTweens.length) {
      if (isNaN(speedFactor) || 0 === speedFactor) speedFactor = 1;
      delta *= speedFactor;
      if (0 !== delta) for (let i = 0; i < activeTweens.length; i++) activeTweens[i].tick(delta, false);
    }
  }, false);
  $.fn.finishTypewrite = function () {
    return this.each(function () {
      const target = $(this),
        state = target.data("typewriteState");
      finishTypewriteState(target, state, true);
    });
  };
  /* options: { delay, speedUpOnClick, callback, animateScroll, scrollPadding,
   * scrollPollIntervalInChars, wait, soundLoop, volume, type }.
   * type === "return-tween": trả tween cho caller tự quản (không tự đẩy vào
   * activeTweens). RTL: delay ×5 (gõ theo từ nên chậm lại), poll scroll /5. */
  $.fn.typewrite = function (options) {
    let target, fullText, spanContainer, markers, tmpU, i;

    options || (options = {});
    // tmpD: (1) cờ ngôn ngữ RTL → (2) hệ số giãn delay cục bộ (1 thường,
    // 10 sau tag [delay:slow]). QUIRK: "options &&" dưới đây luôn đúng vì
    // vừa gán {} ở trên.
    let tmpD = Localization.isRTLLanguage(),
      settings = {
        selector: this,
        delay: 100,
        speedUpOnClick: false,
        callback: null,
        animateScroll: true,
        scrollPadding: 25,
        scrollPollIntervalInChars: 50,
      };
    options && $.extend(settings, options);
    tmpD && ((settings.delay *= 5), (settings.scrollPollIntervalInChars /= 5));
    speedFactor = 1;
    // gameIdAtStart chống race: click tăng tốc chỉ ăn khi vẫn là phiên game cũ.
    const gameIdAtStart = GameManager.gameId,
      onSpeedUpClick = function (unused) {
        GameManager.gameId == gameIdAtStart && (speedFactor = (speedFactor + 2.5).clamp(1, 10));
      };
    if (options.speedUpOnClick) {
      const originalCallback = settings.callback;
      settings.callback = function () {
        $(window).off("click", onSpeedUpClick);
        originalCallback();
      };
    }
    // Tách text thành span con. Tag "[pause:" / "[delay:" được nhặt vào
    // markers theo CHỈ SỐ SPAN KẾ TIẾP (children().length tại lúc parse).
    // tmpU: (1) buffer ký tự đang gom → (2) vị trí bắt đầu value trong tag
    //       (số, làm fromIndex cho indexOf) → (3) chuỗi value đã cắt → reset "".
    // QUIRK: nhận diện tag bằng so sánh CẢ BUFFER == "[" — LTR luôn đúng vì
    // buffer flush từng ký tự; RTL gom theo từ nên tag dính sau chữ khác
    // trong buffer sẽ không được nhận diện.
    for (
      target = $(settings.selector),
        fullText = target.text().replaceAll("<br />", "\n"),
        spanContainer = $("<span></span>"),
        markers = {},
        tmpU = "",
        i = 0;
      i < fullText.length;
      i++
    )
      if (((tmpU += fullText[i]), "[" == tmpU)) {
        let rest = fullText.substr(i);
        rest.startsWith("[pause:")
          ? ((tmpU = i + 7),
            (i = fullText.indexOf("]", tmpU)),
            (tmpU = fullText.substr(tmpU, i - tmpU)),
            (markers[spanContainer.children().length] = { type: "pause", value: parseFloat(tmpU) }),
            (tmpU = ""))
          : rest.startsWith("[delay:") &&
            ((tmpU = i + 7),
            (i = fullText.indexOf("]", tmpU)),
            (tmpU = fullText.substr(tmpU, i - tmpU)),
            (markers[spanContainer.children().length] = { type: "delay", value: tmpU }),
            (tmpU = ""));
      } else
        "\n" == tmpU
          ? (spanContainer.append($("<br />")), (tmpU = ""))
          : tmpD
            ? " " == fullText[i] && (spanContainer.append($("<span></span>").text(tmpU)), (tmpU = ""))
            : (spanContainer.append($("<span></span>").text(tmpU)), (tmpU = ""));
    "" != tmpU && spanContainer.append($("<span></span>").text(tmpU));
    const revealFns = [];
    spanContainer.children().each(function () {
      $(this).css({ opacity: 0 });
    });
    target.empty();
    target.append(spanContainer);
    // lastScrollTop: vị trí đã cuộn xa nhất (chỉ cuộn tiến); targetHeight:
    // cao target (đo lười lần đầu); charsSincePoll: đếm ký tự giữa 2 lần
    // poll vị trí cuộn (đo position mỗi ký tự sẽ quá đắt).
    let lastScrollTop = 0,
      targetHeight = 0,
      charsSincePoll = 0,
      totalChars = spanContainer.children().length,
      scrollParent = target.parent();
    spanContainer.children().each(function (index) {
      (function (charIndex, span) {
        revealFns.push(function () {
          span.css({ opacity: 1 });
          if (
            settings.animateScroll &&
            (charsSincePoll++ >= settings.scrollPollIntervalInChars - 1 || charIndex == totalChars - 1)
          ) {
            charsSincePoll = 0;
            0 == targetHeight && (targetHeight = target.height());
            const scrollTo =
              settings.scrollPadding + span.position().top - target.position().top - targetHeight;
            0 < scrollTo &&
              lastScrollTop < scrollTo &&
              (scrollParent.stop().animate({ scrollTop: scrollTo }, 600), (lastScrollTop = scrollTo));
          }
        });
      })(index, $(this));
    });
    // Build chuỗi tween: mỗi ký tự = wait(delay × tmpD) + call(reveal).
    // Gặp marker pause: tắt tiếng gõ → wait → bật lại tiếng → reveal.
    let tween = createjs.Tween.get(target),
      typewriteState = {
        tween: null,
        timer: null,
        onSpeedUpClick: onSpeedUpClick,
        soundLoop: options.soundLoop,
        callback: settings.callback,
        finished: false,
        removeFromActiveTweens: "return-tween" != options.type,
      };
    options.wait && (tween = tween.wait(options.wait));
    options.soundLoop &&
      (tween = tween.call(function () {
        Sound.playSoundLoop(options.soundLoop, options.volume);
      }));
    tmpD = 1;
    for (i = 0; i < revealFns.length; i++) {
      if (markers.hasOwnProperty(i))
        if ("pause" == markers[i].type) {
          tween = tween
            .call(function () {
              options.soundLoop && Sound.stopSound(options.soundLoop);
            })
            .wait(markers[i].value)
            .call(function () {
              options.soundLoop && Sound.playSoundLoop(options.soundLoop, options.volume);
            })
            .call(revealFns[i]);
          continue;
        } else "delay" == markers[i].type && (tmpD = "slow" == markers[i].value ? 10 : 1);
      tween = tween.wait(settings.delay * tmpD).call(revealFns[i]);
    }
    typewriteState.tween = tween;
    target.data("typewriteState", typewriteState);
    tween.call(function () {
      finishTypewriteState(target, typewriteState, false);
    });
    if ("return-tween" === options.type) return tween;
    // Đợi 1 nhịp delay rồi mới đẩy vào activeTweens + đăng ký click tăng tốc.
    typewriteState.timer = setTimeout(function () {
      typewriteState.finished ||
        (activeTweens.push(tween), settings.speedUpOnClick && $(window).on("click", onSpeedUpClick));
    }, settings.delay);
  };
})(jQuery);
(function () {
  let gatherInsights;

  /* Hoàn tất post-mortem một game: KHÔNG mở dialog — gom insight rồi đẩy
   * notification "Game Report" vào hộp thư thường (kèm tag [pause:500] để
   * typewrite ngắt nhịp giữa các mục). notification.text = id game. */
  UI.showPostMortemComplete = function (notification, onDone) {
    let insights, lastCategory, message, itemNumber, i;

    GameManager.company.activeNotifications.remove(notification);
    const game = GameManager.company.getGameById(notification.text);
    if (game) {
      // itemNumber: số thứ tự trong nhóm (reset khi sang category mới).
      // QUIRK: ngăn cách nhóm bằng "{n}" literal — placeholder lỗi (đáng lẽ
      // xuống dòng), hiển thị nguyên văn "{n}" trong report (cùng họ với
      // quirk "{n}" ở release-game.js).
      for (
        insights = gatherInsights(game), message = "", itemNumber = 0, i = 0;
        i < insights.length;
        i++, itemNumber++
      ) {
        let insight = insights[i];
        lastCategory || (lastCategory = insight.category);
        lastCategory != insight.category &&
          ((message += "{n}" + "We have some additional insights:".localize() + "\n"),
          (itemNumber = 0),
          (lastCategory = insight.category));
        0 < i && (message += "[pause:500]");
        message += "\n{0}. {1}".format(itemNumber + 1, insights[i].msg);
      }
      0 === insights.length && (message = "No new insights".localize());
      GameManager.company.notifications.push(
        new Notification(
          "Game Report".localize(),
          "Our post-release analysis of {0} is complete and we got the following results:"
            .localize()
            .format(game.title) +
            "\n" +
            message,
          { type: NotificationType.GameReports }
        )
      );
    }
    GameManager.resume(true);
    onDone && onDone();
  };
  /* Thu thập insight post-mortem — trả mảng { category, msg }.
   * Nhóm "1": knowledge học dần kèm xác suất (combo, trọng số mission,
   * platform-genre, platform-audience, topic-audience — xác suất nền 0.2,
   * chắc chắn nếu trọng số <= 0.7, +0.4 mỗi game lặp lại). Nhóm "2": lời
   * khuyên vận hành (nhân viên mới, dồn team, tự phát hành). Nhóm "3"
   * (pirateMode): tỉ lệ crack + hiệu quả DRM. */
  gatherInsights = function (game) {
    let tmpK, tmpM, tmpL, tmpG, tmpN, missionDef, platform, genre, audience;

    // tmpK: (1) text mức combo → (2) text trọng số mission → (3) text mức
    //       factor → (4) text hiệu quả DRM.
    // tmpM: (1) câu combo → (2) ds mission chưa có knowledge → (3) chỉ số
    //       vòng lặp (dùng lại cho nhiều vòng) → (4) câu "nhân viên mới".
    // tmpL: (1) ds mission được chọn ngẫu nhiên → (2) xác suất học knowledge
    //       → (3) ds nhân viên mới.
    // tmpG: (1) mission đang xét → (2) số game đã ra trên platform (trừ 1)
    //       → (3) chỉ số vòng lặp staff.
    // tmpN: (1) trọng số genre của mission → (2) câu insight mission → (3)
    //       trọng số platform/topic → (4) chuỗi tên staff nối nhau.
    let company = GameManager.company,
      insights = [],
      category = "1";
    if (!Knowledge.hasComboKnowledge(company, game)) {
      tmpK = Knowledge.getComboHintText(game);
      Knowledge.setComboKnowledge(company, game);
      ((tmpM = "{0} and {1} is a {2} combination."
        .localize()
        .format(game.topic.name, game.getGenreDisplayName(), tmpK)),
        (tmpM = tmpM.replace("a okay", "an okay")));
      insights.push({ category: category, msg: tmpM });
    }
    tmpM = game.featureLog
      .filter((entry) => {
        return "mission" === entry.missionType;
      })
      .filter((entry) => {
        return !Knowledge.hasMissionWeightingKnowledge(company, entry, game, false);
      });
    if (0 < tmpM.length) {
      // Chọn ngẫu nhiên 1 mission, 10% cơ hội thêm mission thứ 2.
      tmpL = [tmpM.pickRandom()];
      1 < tmpM.length && 0.9 < company.getRandom() && tmpL.push(tmpM.except(tmpL).pickRandom());
      for (tmpM = 0; tmpM < tmpL.length; tmpM++) {
        tmpG = tmpL[tmpM];
        // BUG GỐC (beautified 11643): lời gọi đứng trơ — kết quả bị vứt.
        General.getGameSizeDurationFactor(game.gameSize);
        ((tmpN = Missions.getGenreWeighting(tmpG, game)),
          (missionDef = Missions.getMissionWithId(tmpG.id)),
          (tmpK = Knowledge.getMissionWeightingDisplayText(tmpN, true)),
          (tmpN = "{0} seems to be {1} for this type of game."
            .localize()
            .format(missionDef.name, tmpK)));
        insights.push({ category: category, msg: tmpN });
        Knowledge.setMissionWeightingKnowledge(company, tmpG, game);
      }
    }
    for (tmpM = 0; tmpM < game.platforms.length; tmpM++) {
      ((platform = game.platforms[tmpM]), (genre = game.genre));
      // BUG GỐC (beautified 11656): "game.genre.id == genre.id" LUÔN ĐÚNG
      // (genre vừa gán từ game.genre) — bộ đếm đếm mọi game từng ra trên
      // platform, không lọc genre như ý định.
      if (
        !Knowledge.hasPlatformGenreWeightingKnowledge(company, platform, genre) &&
        ((tmpN = GameGenre.getGenreWeighting(platform.genreWeightings, genre)),
        (tmpL = 0.2),
        0.7 >= tmpN
          ? (tmpL = 1)
          : ((tmpG =
              company.gameLog.count(function (pastGame) {
                return pastGame.platforms.first(function (pastPlatform) {
                  return pastPlatform.id == platform.id && game.genre.id == genre.id;
                });
              }) - 1),
            (tmpL += 0.4 * tmpG)),
        company.getRandom() < tmpL)
      ) {
        Knowledge.setPlatformGenreWeightingKnowledge(company, platform, genre);
        tmpK = Knowledge.getFactorAdj(tmpN, true);
        insights.push({
          category: category,
          msg: "Platform genre-match ({0}/{1}): {2}."
            .localize()
            .format(platform.name, genre.name, tmpK),
        });
        break;
      }
    }
    if (company.canSetTargetAudience()) {
      // BUG GỐC (beautified 11668): tương tự trên — "game.targetAudience ==
      // audience" luôn đúng, không lọc audience của game cũ.
      for (audience = game.targetAudience, tmpM = 0; tmpM < game.platforms.length; tmpM++)
        if (
          ((platform = game.platforms[tmpM]),
          !Knowledge.hasPlatformAudienceWeightingKnowledge(company, platform, audience) &&
            ((tmpN = Platforms.getAudienceWeighting([platform], audience, true)),
            (tmpL = 0.2),
            0.7 >= tmpN
              ? (tmpL = 1)
              : ((tmpG =
                  company.gameLog.count(function (pastGame) {
                    return pastGame.platforms.first(function (pastPlatform) {
                      return pastPlatform.id == platform.id && game.targetAudience == audience;
                    });
                  }) - 1),
                (tmpL += 0.4 * tmpG)),
            company.getRandom() < tmpL))
        ) {
          Knowledge.setPlatformAudienceWeightingKnowledge(company, platform, audience);
          tmpK = Knowledge.getFactorAdj(tmpN, true);
          insights.push({
            category: category,
            msg: "Platform audience-match ({0}/{1}): {2}."
              .localize()
              .format(platform.name, General.getAudienceLabel(audience), tmpK),
          });
          break;
        }
      // Bản topic-audience dưới đây viết ĐÚNG scope pastGame (đối chứng
      // cho 2 bug trên).
      const topic = game.topic;
      Knowledge.hasTopicAudienceWeightingKnowledge(company, topic, audience) ||
        ((tmpN = General.getAudienceWeighting(topic.audienceWeightings, audience)),
        (tmpL = 0.2),
        0.7 >= tmpN
          ? (tmpL = 1)
          : ((tmpG =
              company.gameLog.count(function (pastGame) {
                return pastGame.topic.id == topic.id && pastGame.targetAudience == audience;
              }) - 1),
            (tmpL += 0.4 * tmpG)),
        company.getRandom() < tmpL &&
          (Knowledge.setTopicAudienceWeightingKnowledge(company, topic, audience),
          (tmpK = Knowledge.getFactorAdj(tmpN, true)),
          insights.push({
            category: category,
            msg: "Topic audience-match ({0}/{1}): {2}."
              .localize()
              .format(topic.name, General.getAudienceLabel(audience), tmpK),
          })));
    }
    category = "2";
    game.flags.sameGenreTopic &&
      insights.push({
        category: category,
        msg: "The market really doesn't like when we publish very similar games too close to each other.".localize(),
      });
    if (
      game.flags.newStaffIds &&
      ((tmpL = game.flags.newStaffIds
        .map((staffId) => {
          return GameManager.company.staff.first(function (member) {
            return member.id == staffId;
          });
        })
        .filter((member) => {
          return member;
        })),
      0 < tmpL.length)
    ) {
      tmpN = tmpL[0].name;
      for (tmpG = 1; tmpG < tmpL.length; tmpG++) tmpN += ", {0}".format(tmpL[tmpG].name);
      tmpM =
        1 == tmpL.length
          ? "{0} is still new to the team.".localize("{0} is a single name").format(tmpN)
          : "{0} are still new to the team.".localize("{0} is a list of names").format(tmpN);
      tmpM += " " + "A few more games and the team will have higher potential".localize();
      insights.push({ category: category, msg: tmpM });
    }
    1 < company.staff.length &&
      game.flags.teamContribution &&
      0.8 >= game.flags.teamContribution &&
      insights.push({
        category: category,
        msg: "We should try to focus our entire team on the development of a game.".localize(),
      });
    // Lời khuyên tự phát hành và ngược lại — mỗi nhánh 20% cơ hội xuất hiện.
    "small" != game.gameSize &&
      (game.flags.royaltyRate && game.flags.fansAtLaunch > Sales.getTargetFans(company, game)
        ? 0.2 > company.getRandom() &&
          insights.push({
            category: category,
            msg: "Our fan base is big enough to make self-publishing {0} games viable. Unless a publishing deal gives us a great royalty rate we are likely better off publishing {0} games ourselves"
              .localize()
              .format(General.getGameSizeLabel(game.gameSize)),
          })
        : !game.flags.royaltyRate &&
          game.flags.fansAtLaunch < Sales.getTargetFans(company, game) &&
          0.2 > company.getRandom() &&
          insights.push({
            category: category,
            msg: "Self-publishing {1} games will be most efficient when we have at least {0} fans. Publishing deals can give us great exposure and help us reach more players."
              .localize()
              .format(
                UI.getShortNumberString(Sales.getTargetFans(company, game)),
                General.getGameSizeLabel(game.gameSize)
              ),
          }));
    // QUIRK: drmStrength ngoài 1/2/-1 thì tmpK GIỮ GIÁ TRỊ CŨ của phase
    // trước (text factor) — guard "tmpK &&" vẫn truthy nên câu DRM dùng rác.
    if (
      company.flags.pirateMode &&
      ((category = "3"),
      insights.push({
        category: category,
        msg: "Approximately {0}% of players pirated {1}."
          .localize("{0} is a number, {1} is game title")
          .format(Math.floor(game.flags.piracyRate), game.title),
      }),
      0 != game.flags.drmStrength)
    ) {
      switch (game.flags.drmStrength) {
        case 1:
          tmpK = "acceptable".localize();
          break;
        case 2:
          tmpK = "excellent".localize();
          break;
        case -1:
          tmpK = "inadequate".localize();
      }
      tmpK &&
        insights.push({
          category: category,
          msg: "The effectiveness of our copy protection technology was {0}.".localize().format(tmpK),
        });
    }
    return insights;
  };
})();
