/**
 * ReleaseGame — hộp thoại phát hành game: đếm điểm Tech/Design (kỷ lục mới → fanfare
 * "newRecord"), cộng dồn bonus XP (New Topic +0.2 / New Combo +0.3 / Good Management
 * +0.3), rồi lần lượt trượt vào các thanh XP — mission (cam), feature liên quan theo
 * focus (xanh da trời), DRM khi pirateMode (xám), từng nhân viên có tham gia (đỏ,
 * thưởng workload sát 100, phạt ×0.1 khi workload NaN). XP CHỈ THẬT SỰ ÁP khi bấm OK
 * hoặc xác nhận vứt game (applyXpGains); OK còn gom thông báo tăng lương + special
 * training (lvl 5), gọi General.releaseGame + autoSave. Tween tick TAY qua tick
 * listener (klug_* props); click giữ window tăng tốc ×5; mọi callback animation đều
 * check gameId đề phòng load game khác giữa chừng. RNG seed = lastUpdate của entry
 * featureLog đầu → lượng XP tái lập được.
 *
 * QUIRK GIỮ NGUYÊN:
 * - _showReleaseGame: staff.filter(return !0) — filter luôn-đúng chỉ để copy mảng.
 * - Xác nhận VỨT game vẫn gọi applyXpGains — kinh nghiệm tính cả khi không phát hành.
 * - Thông báo tăng lương/training: entry thứ 5 (j==4) nối bằng "{n}" thay vì "\n".
 * - Giá trị tween gắn thẳng lên jQuery object qua props tự chế klug_int_text (text
 *   nguyên dương), klug_number_int_text (text có dấu +/−), css_width_percent,
 *   klug_progress — tick listener đọc và đổ vào DOM.
 */

import { UI } from "../init.js";
import { GameManager } from "../../../core/game-manager.js";
import { Character, CharacterState } from "../../../domain/models/character.js";
import { Sound } from "../../../core/sound.js";
import { General } from "../../../domain/simulation/general.js";
import { Notification, NotificationType } from "../../../domain/models/notification.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  let speedUpAnimations, applyXpGains, animationCompleted, finishReleaseGameAnimationsFn;

  // Dừng mọi nhân viên đang làm việc + reset điểm thừa, tắt status bar rồi mở dialog
  // phát hành; game đã bị trash giữa chừng (currentGame null) thì chỉ dọn dẹp + resume.
  UI._showReleaseGame = function (notification, onClosed) {
    for (
      let staff = GameManager.company.staff.filter((member) => {
          return true;
        }),
        i = 0;
      i < staff.length;
      i++
    )
      (staff[i].state === CharacterState.Working &&
        ((staff[i].state = CharacterState.Idle), (staff[i].currentFeature = null)),
        staff[i].resetLeftOverPoints());
    runtimeGlobals.VisualsManager.gameStatusBar.endDevelopment();
    GameManager.company.currentGame
      ? UI.showReleaseGameDialog({
          skipAnimation: GameManager.company.currentGame.flags.releasePlanningReady,
          disableCheckForNotifications: true,
          onClose: function () {
            const keepReleaseFlowOpen =
              GameManager.company.currentGame &&
              GameManager.company.currentGame.flags &&
              "releasePlanning" === GameManager.company.currentGame.flags.releaseDialogStage;
            runtimeGlobals.Research.checkForNewResearch();
            GameManager.removeFromActiveNotifications(notification);
            if (!keepReleaseFlowOpen) {
              GameManager.notifyIdleState();
              onClosed && onClosed();
            }
          },
        })
      : (GameManager.resume(true),
        runtimeGlobals.Research.checkForNewResearch(),
        GameManager.removeFromActiveNotifications(notification),
        GameManager.notifyIdleState(),
        onClosed && onClosed());
  };
  // Dựng dialog: tên game (sửa được), ẩn các phần tử sẽ hiện dần trong animation.
  UI.showReleaseGameDialog = function (options) {
    const dialog = $("#releaseGameDialog"),
      game = GameManager.company.currentGame;
    game.flags.releaseDialogStage = "releaseGame";
    dialog.find(".releaseGameNameDisplay").text("{0}".localize("{0} game name").format(game.title));
    dialog
      .find(".releaseGameNameInput")
      .attr("value", "{0}".localize("{0} game name").format(game.title));
    dialog.find(".okButton").hide();
    dialog
      .find(".skipButton")
      .hide()
      .clickExclOnce(function () {
        Sound.click();
        finishReleaseGameAnimationsFn && finishReleaseGameAnimationsFn();
      });
    dialog.find(".trashGameButton").unbind("click").click(UI.trashGameClick).hide();
    dialog.find(".releaseGameNameEditButton").unbind("click").click(UI.releaseGameNameEditButtonClick);
    dialog
      .find(".releaseGameNameEditOKButton")
      .unbind("click")
      .click(UI.releaseGameNameEditOKButtonClick);
    dialog.find(".pointsContainer").hide();
    dialog.find(".pointsNewRecord").hide();
    dialog.find(".xpTitle").hide();
    dialog.find(".xpBonus").hide();
    UI.showModalContent("#releaseGameDialog", {
      onOpen: function () {
        UI._startReleaseGameDialogAnimations(options && options.skipAnimation);
      },
      onClose: options.onClose,
      disableCheckForNotifications: options.disableCheckForNotifications,
    });
  };
  UI.releaseGameNameEditButtonClick = function () {
    const modalData = $(".simplemodal-data");
    modalData.find(".gameNameDisplay").transit({ opacity: 0 }, 500);
    const editField = modalData.find(".gameNameEdit");
    editField.show().css("opacity", 0).transit({ opacity: 1 }, 500);
    setTimeout(function () {
      editField.focus();
    }, 100);
  };
  // OK sửa tên: đổi title của game; khác tên cũ thì cắm cờ hasCustomName.
  UI.releaseGameNameEditOKButtonClick = function () {
    const modalData = $(".simplemodal-data"),
      newName = modalData.find(".releaseGameNameInput")[0].value;
    newName &&
      (modalData.find(".gameNameDisplay").transit({ opacity: 1 }, 500),
      modalData.find(".gameNameEdit").transit({ opacity: 0 }, 500, null, function () {
        modalData.find(".gameNameEdit").hide();
      }),
      modalData.find(".releaseGameNameDisplay").text(newName),
      GameManager.company.currentGame.title != newName &&
        (GameManager.company.currentGame.flags.hasCustomName = true),
      (GameManager.company.currentGame.title = newName));
  };
  // Tween tick tay (giờ thực): trước mỗi tick đổ các props klug_* của target vào DOM.
  let activeTweens = [],
    tweenSpeedFactor = 1;
  GameManager.addTickListener(function (elapsedMs) {
    let intValue;

    if (activeTweens && 0 < activeTweens.length) {
      elapsedMs *= tweenSpeedFactor;
      for (let i = 0; i < activeTweens.length; i++) {
        let tween = activeTweens[i],
          target = tween._target;
        target.klug_progress && target.progressbar({ value: target.klug_progress });
        target.css_width_percent && target.css({ width: target.css_width_percent + "%" });
        if (target.klug_int_text) {
          intValue = Math.floor(target.klug_int_text);
          target.text(intValue);
        }
        target.klug_number_int_text &&
          ((intValue = Math.floor(target.klug_number_int_text)),
          target.text(0 == intValue ? intValue : 0 < intValue ? "+" + intValue : "-" + intValue));
        tween.tick(elapsedMs, false);
      }
    }
  });
  // applyXpGains: closure áp XP (gán ở _startReleaseGameDialogAnimations, gọi một lần
  // duy nhất từ OK hoặc xác nhận vứt game rồi set null).
  ((speedUpAnimations = function () {
    tweenSpeedFactor = 5;
  }),
    (animationCompleted = false),
    (finishReleaseGameAnimationsFn = null));
  // Registers (minifier tái sử dụng — phase đánh dấu inline):
  // tmpP: (1) seed RNG (lastUpdate featureLog đầu) → (2) phần tử .technologyPoints
  //       → (3) chỉ số các vòng lặp → (4) hệ số thời lượng gameSize (rồi lại chỉ số).
  // tmpR: (1) phần tử .designPoints → (2) danh sách bonus XP → (3) lượng XP đang tính
  //       → (4) record bar XP → (5) nhân viên đang xét → (6) chuỗi template font
  //       → (7) record bar đang render.
  // tmpW: (1) danh sách feature của game → (2) feature DRM (pirateMode) → (3) font
  //       family → (4) card clone đang render.
  // tmpC: (1) mission/feature đang cộng XP → (2) cỡ chữ chung cho các bar (14 = giữ mặc định).
  // tmpJ: (1) hệ số % focus của mission → (2) danh sách tên đo font.
  // tmpK: (1) feature liên quan mission (showXPGain) → (2) danh sách nhãn "Lvl. n" đo font.
  // tmpM: (1) template .releaseGameFeatureTemplate → (2) tween kết thúc (hiện OK).
  UI._startReleaseGameDialogAnimations = function (skipAnimation) {
    let totalDelay,
      game,
      tmpP,
      rng,
      techRecord,
      designRecord,
      tmpR,
      tween,
      xpMultiplier,
      bonusLabels,
      bonusModifierEl,
      displayedMultiplier,
      xpBars,
      tmpW,
      tmpC,
      tmpJ,
      tmpK,
      j,
      salaryRaises,
      lvl5Staff;

    let gameId = GameManager.gameId,
      company = GameManager.company,
      tmpM = $(".releaseGameFeatureTemplate"),
      modalData = $(".simplemodal-data"),
      featuresContainer = modalData.find(".featuresContainer");
    featuresContainer.empty();
    activeTweens = [];
    tweenSpeedFactor = 1;
    animationCompleted = false;
    ((totalDelay = 0),
      (game = company.currentGame),
      (tmpP = game.featureLog.first().lastUpdate),
      (rng = new MersenneTwister(tmpP)),
      (techRecord =
        0 < company.gameLog.length &&
        !company.gameLog.some((released) => {
          return released.technologyPoints > game.technologyPoints;
        })),
      (designRecord =
        0 < company.gameLog.length &&
        !company.gameLog.some((released) => {
          return released.designPoints > game.designPoints;
        })),
      (tmpP = modalData.find(".technologyPoints")),
      (tmpR = modalData.find(".designPoints")));
    tmpP.klug_int_text = 0;
    tmpR.klug_int_text = 0;
    activeTweens.push(
      createjs.Tween.get(tmpP)
        .wait(200)
        .call(function () {
          $(window).on("click", speedUpAnimations);
        })
    );
    Sound.playSoundLoop("pointCount", 1);
    // Đếm điểm Tech rồi Design (1.8s mỗi bên); đạt kỷ lục → kèn + nong cao container.
    tween = createjs.Tween.get(tmpP)
      .to({ klug_int_text: game.technologyPoints }, 1800)
      .call(function () {
        techRecord &&
          gameId == GameManager.gameId &&
          (Sound.playSoundOnce("newRecord", 0.7),
          UI.maxFont("bold", modalData.find(".technologyPointsNewRecord"), 16),
          modalData.find(".technologyPointsNewRecord").fadeIn().effect("pulsate", { times: 3 }),
          modalData.find(".pointDisplayContainer").transition({ height: 120 }),
          modalData.find(".featuresContainer").transition({ height: 250 }));
      });
    activeTweens.push(tween);
    tween = createjs.Tween.get(tmpR)
      .to({ klug_int_text: game.designPoints }, 1800)
      .call(function () {
        if (designRecord) {
          if (gameId != GameManager.gameId) return;
          Sound.playSoundOnce("newRecord", 0.7);
          UI.maxFont("bold", modalData.find(".designPointsNewRecord"), 16);
          modalData.find(".designPointsNewRecord").fadeIn().effect("pulsate", { times: 3 });
          modalData.find(".pointDisplayContainer").transition({ height: 120 });
          modalData.find(".featuresContainer").transition({ height: 250 });
        }
        Sound.stopSound("pointCount");
      });
    activeTweens.push(tween);
    totalDelay += 1800;
    tmpR = [];
    game.flags.isNewTopic && tmpR.push({ bonus: 0.2, label: "New Topic".localize() });
    game.flags.isNewCombination && tmpR.push({ bonus: 0.3, label: "New Combo".localize() });
    game.isStaffResponsibilityEnabled() &&
      (company.staff.count(function (member) {
        return game.getRatioWorked(member) && 101 <= General.getEffectiveWorkload(member, game);
      }) ||
        tmpR.push({ bonus: 0.3, label: "Good Management".localize() }));
    ((xpMultiplier =
      1 +
      tmpR.sum(function (entry) {
        return entry.bonus;
      })),
      (bonusLabels = ""),
      (bonusModifierEl = modalData.find(".xpBonusModifier").hide()));
    // Hiện từng bonus cách nhau 1.2s, nhân dồn vào displayedMultiplier.
    if (1 != xpMultiplier) {
      for (
        displayedMultiplier = 1, tween = createjs.Tween.get(bonusModifierEl).wait(totalDelay), tmpP = 0;
        tmpP < tmpR.length;
        tmpP++
      )
        ((function (entry, idx) {
          tween = tween.wait(1200 * idx).call(function () {
            gameId == GameManager.gameId &&
              ((displayedMultiplier += entry.bonus),
              0 != idx && (bonusLabels += ", "),
              (bonusLabels += entry.label),
              bonusModifierEl.text(
                "(Bonus: x{0} - {1})"
                  .localize("{0} bonusMultiplier, {1} label")
                  .format(Math.roundToDecimals(displayedMultiplier, 2), bonusLabels)
              ),
              bonusModifierEl.effect("pulsate", { times: 2 }));
          });
        })(tmpR[tmpP], tmpP),
          (totalDelay += 1200));
      activeTweens.push(tween);
    }
    tmpP = General.getGameSizeDurationFactor(game.gameSize);
    1 < tmpP && (tmpP *= 0.7);
    // Bar XP mission: nền 150+45·rng, pha trộn 30% cứng + 70% theo % focus, ×0.75.
    for (
      xpMultiplier = xpMultiplier * tmpP, xpBars = [], tmpW = game.features, tmpP = 0;
      tmpP < game.featureLog.length;
      tmpP++
    ) {
      let logEntry = game.featureLog[tmpP];
      if ("mission" == logEntry.missionType) {
        ((tmpC = General.getMission(logEntry.id)),
          (tmpJ = tmpC.percentage ? tmpC.percentage / 100 : 1),
          (tmpR = (150 + 45 * rng.random()) * xpMultiplier),
          (tmpR = 0.3 * tmpR + 0.7 * tmpR * tmpJ),
          (tmpR = 0.75 * tmpR),
          (tmpR = {
            originalItem: tmpC,
            name: tmpC.name,
            level: runtimeGlobals.LevelCalculator.getLevel(tmpC.experience),
            progress: runtimeGlobals.LevelCalculator.getProgressToNextLevel(tmpC.experience),
            xpGain: tmpR,
            progressColor: "orange",
            progressGainColor: "#FFC456",
            cssClass: "gameFeatureXPBar",
          }));
        tmpR.newLevel = runtimeGlobals.LevelCalculator.getLevel(tmpC.experience + tmpR.xpGain);
        tmpR.progressGain =
          runtimeGlobals.LevelCalculator.getProgressToLevel(
            tmpR.level + 1,
            tmpC.experience + tmpR.xpGain
          ) - tmpR.progress;
        xpBars.push(tmpR);
        // Feature thuộc mission (showXPGain): nền 270+81·rng, cùng công thức.
        for (
          tmpK = tmpW.filter((feature) => {
            return feature.showXPGain && feature.category === logEntry.id;
          }),
            j = 0;
          j < tmpK.length;
          j++
        )
          ((tmpC = General.getFeature(tmpK[j].id)),
            (tmpR = (270 + 81 * rng.random()) * xpMultiplier),
            (tmpR = 0.3 * tmpR + 0.7 * tmpR * tmpJ),
            (tmpR *= 0.75),
            (tmpR = {
              originalItem: tmpC,
              name: tmpC.name,
              level: runtimeGlobals.LevelCalculator.getLevel(tmpC.experience),
              progress: runtimeGlobals.LevelCalculator.getProgressToNextLevel(tmpC.experience),
              xpGain: tmpR,
              progressColor: "#00BFFF",
              progressGainColor: "#8CE2FF",
              cssClass: "relatedGameFeatureXPBar",
            }),
            (tmpR.newLevel = runtimeGlobals.LevelCalculator.getLevel(tmpC.experience + tmpR.xpGain)),
            (tmpR.progressGain =
              runtimeGlobals.LevelCalculator.getProgressToLevel(
                tmpR.level + 1,
                tmpC.experience + tmpR.xpGain
              ) - tmpR.progress),
            xpBars.push(tmpR));
      }
    }
    // Pirate mode: feature nhóm DRM cộng XP riêng (40% cứng + 40% ngẫu nhiên).
    if (company.flags.pirateMode)
      for (
        tmpW = game.features.filter((feature) => {
          return "DRM" == feature.category;
        }),
          tmpP = 0;
        tmpP < tmpW.length;
        tmpP++
      )
        ((tmpC = tmpW[tmpP]),
          (tmpR = (270 + 81 * rng.random()) * xpMultiplier),
          (tmpR = 0.4 * tmpR + 0.4 * tmpR * rng.random()),
          (tmpR *= 0.75),
          (tmpR = {
            originalItem: tmpC,
            name: tmpC.name,
            level: runtimeGlobals.LevelCalculator.getLevel(tmpC.experience),
            progress: runtimeGlobals.LevelCalculator.getProgressToNextLevel(tmpC.experience),
            xpGain: tmpR,
            progressColor: "#404040",
            progressGainColor: "gray",
            cssClass: "drmTechXPBar",
          }),
          (tmpR.newLevel = runtimeGlobals.LevelCalculator.getLevel(tmpC.experience + tmpR.xpGain)),
          (tmpR.progressGain =
            runtimeGlobals.LevelCalculator.getProgressToLevel(
              tmpR.level + 1,
              tmpC.experience + tmpR.xpGain
            ) - tmpR.progress),
          xpBars.push(tmpR));
    // Bar XP nhân viên: nền 80+32·rng × tỉ lệ tham gia; workload chuẩn (gần 100) thưởng
    // tới +50%, workload NaN phạt ×0.1. apply() mới là lúc ghi XP thật: lên cấp → đổi
    // qualityFactor, tăng lương ngẫu nhiên (trừ người chơi id 0), lvl 5 → special training.
    // tmpF: (1) tỉ lệ tham gia → (2) workload hiệu dụng → (3) hệ số thưởng workload
    //       → (4) record bar XP.
    for (salaryRaises = [], lvl5Staff = [], tmpP = 0; tmpP < company.staff.length; tmpP++)
      ((tmpR = company.staff[tmpP]),
        game.getRatioWorked(tmpR) &&
          (function (member) {
            let xp, level, xpGain, tmpF;

            ((xp = member.experience),
              (level = runtimeGlobals.LevelCalculator.getLevel(xp)),
              (xpGain = (80 + 32 * rng.random()) * xpMultiplier),
              (tmpF = game.getRatioWorked(member)),
              (xpGain = xpGain * tmpF.clamp(0, 1)),
              (xpGain = 0.75 * xpGain),
              (tmpF = General.getEffectiveWorkload(member, game)));
            undefined != tmpF &&
              (isNaN(tmpF)
                ? (xpGain *= 0.1)
                : ((tmpF = 0.5 * (1 - 1 * (Math.abs(tmpF - 100) / 100)).clamp(0, 1)),
                  (xpGain += xpGain * tmpF)));
            tmpF = {
              originalItem: member,
              name: member.name,
              level: level,
              progress: runtimeGlobals.LevelCalculator.getProgressToNextLevel(xp),
              xpGain: xpGain,
              newLevel: runtimeGlobals.LevelCalculator.getLevel(xp + xpGain),
              progressColor: "firebrick",
              progressGainColor: "red",
              cssClass: "staffXPBar",
              apply: function () {
                let raise;
                member.experience += xpGain;
                const newLevel = runtimeGlobals.LevelCalculator.getLevel(member.experience);
                if (newLevel != level) {
                  member.qualityFactor = newLevel / 5;
                  if (0 != member.id) {
                    ((raise = (newLevel - level) * Character.BASE_SALARY_PER_LEVEL),
                      (raise = raise + 0.4 * raise * company.getRandom()),
                      (raise = 1e3 * Math.floor(raise / 1e3)));
                    member.salary += raise;
                    salaryRaises.push({ staff: member, value: raise });
                  }
                  5 == newLevel &&
                    (runtimeGlobals.Tutorial.staffReachedLvl5(),
                    -1 == lvl5Staff.indexOf(member) && lvl5Staff.push(member));
                }
              },
            };
            tmpF.progressGain =
              runtimeGlobals.LevelCalculator.getProgressToLevel(tmpF.level + 1, xp + tmpF.xpGain) -
              tmpF.progress;
            xpBars.push(tmpF);
          })(tmpR));
    // Cỡ chữ chung cho mọi bar: bold nếu có hơn 1 lần lên cấp; đo theo tên dài nhất
    // (195px), nhãn level (53px), chữ "Level Up!" (130px); 14 = giữ mặc định CSS.
    tmpC = 14;
    tmpR = "{0}pt {1}";
    tmpW = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans";
    1 <
      xpBars.count(function (record) {
        return record.level < record.newLevel;
      }) &&
      ((tmpR = "bold {0}pt {1}"),
      (tmpC = UI._getMaxFontSize(tmpR, tmpW, tmpC, 8, 130, 20, ["Level Up!".localize()])));
    tmpJ = [];
    tmpK = [];
    for (tmpP = 0; tmpP < xpBars.length; tmpP++) {
      tmpJ.push(xpBars[tmpP].name);
      let levelLabel = "Lvl. ".localize() + xpBars[tmpP].level;
      0 ==
        tmpK.count(function (label) {
          return label == levelLabel;
        }) && tmpK.push(levelLabel);
    }
    tmpC = UI._getMaxFontSize(tmpR, tmpW, tmpC, 8, 195, 20, tmpJ);
    tmpC = UI._getMaxFontSize(tmpR, tmpW, tmpC, 8, 53, 20, tmpK);
    14 == tmpC && (tmpC = undefined);
    // Mỗi bar một card: trượt vào ("tack"), thanh gain + số XP chạy 800ms, lên cấp thì
    // hiện "Level Up!" sau đó ("levelUp"); các card cách nhau 1.2s.
    for (tmpP = 0; tmpP < xpBars.length; tmpP++)
      ((tmpW = tmpM.clone()),
        undefined != tmpC && tmpW.css("font-size", tmpC + "pt"),
        (tmpR = xpBars[tmpP]),
        (function (card, record) {
          card.find(".featureName").text(record.name);
          card.find(".featureLevel").text("Lvl. ".localize() + record.level);
          const levelUpEl = card.find(".featureLevelUp");
          levelUpEl.hide();
          card
            .find(".featureProgress")
            .css({ width: record.progress - 1 + "%" })
            .css({ "background-color": record.progressColor });
          const gainBar = card
            .find(".featureProgressGain")
            .css({ "background-color": record.progressGainColor });
          gainBar.css_width_percent = 0;
          const gainCaption = card.find(".featureGainCaption");
          gainCaption.klug_number_int_text = 0;
          record.cssClass && card.addClass(record.cssClass);
          card.hide();
          tween = createjs.Tween.get(card)
            .wait(totalDelay)
            .call(function () {
              gameId == GameManager.gameId &&
                (featuresContainer.append(card),
                Sound.playSoundOnce("tack", 0.2),
                card.slideDown("normal"),
                featuresContainer.stop().animate({ scrollTop: card.offset().top }, 600));
            });
          activeTweens.push(tween);
          tween = createjs.Tween.get(gainBar)
            .wait(totalDelay)
            .to({ css_width_percent: record.progressGain }, 800);
          activeTweens.push(tween);
          tween = createjs.Tween.get(gainCaption)
            .wait(totalDelay)
            .to({ klug_number_int_text: record.xpGain }, 800);
          activeTweens.push(tween);
          record.newLevel != record.level &&
            ((tween = createjs.Tween.get(levelUpEl)
              .wait(totalDelay + 800)
              .call(function () {
                gameId == GameManager.gameId &&
                  (levelUpEl.show("slow"),
                  Sound.playSoundOnce("levelUp", 0.4),
                  card.find(".featureLevel").text("Lvl. ".localize() + record.newLevel),
                  card.css("font-weight", "bold"));
              })),
            activeTweens.push(tween));
          totalDelay += 1200;
        })(tmpW, tmpR));
    applyXpGains = function () {
      for (let i = 0; i < xpBars.length; i++) {
        let record = xpBars[i];
        record.apply ? record.apply() : (xpBars[i].originalItem.experience += xpBars[i].xpGain);
      }
    };
    modalData.find(".skipButton").show();
    finishReleaseGameAnimationsFn = function () {
      if (animationCompleted) return;
      animationCompleted = true;
      $(window).off("click", speedUpAnimations);
      Sound.stopSound("pointCount");
      activeTweens = [];
      tweenSpeedFactor = 1;
      modalData.find(".technologyPoints").text(game.technologyPoints).css("opacity", 1);
      modalData.find(".designPoints").text(game.designPoints).css("opacity", 1);
      if (techRecord) {
        modalData.find(".technologyPointsNewRecord").show();
        modalData.find(".pointDisplayContainer").css("height", 120);
        modalData.find(".featuresContainer").css("height", 250);
      }
      if (designRecord) {
        modalData.find(".designPointsNewRecord").show();
        modalData.find(".pointDisplayContainer").css("height", 120);
        modalData.find(".featuresContainer").css("height", 250);
      }
      const bonusEntries = [],
        bonusValues = [];
      game.flags.isNewTopic && (bonusEntries.push("New Topic".localize()), bonusValues.push(0.2));
      game.flags.isNewCombination && (bonusEntries.push("New Combo".localize()), bonusValues.push(0.3));
      game.isStaffResponsibilityEnabled() &&
        (company.staff.count(function (member) {
          return game.getRatioWorked(member) && 101 <= General.getEffectiveWorkload(member, game);
        }) ||
          (bonusEntries.push("Good Management".localize()), bonusValues.push(0.3)));
      if (0 < bonusEntries.length) {
        let bonusOnlyMultiplier = 1;
        for (let bi = 0; bi < bonusValues.length; bi++) bonusOnlyMultiplier += bonusValues[bi];
        bonusModifierEl
          .text(
            "(Bonus: x{0} - {1})"
              .localize("{0} bonusMultiplier, {1} label")
              .format(Math.roundToDecimals(bonusOnlyMultiplier, 2), bonusEntries.join(", "))
          )
          .show();
      }
      featuresContainer.empty();
      const cardTpl = $(".releaseGameFeatureTemplate");
      for (let xi = 0; xi < xpBars.length; xi++) {
        let xRecord = xpBars[xi],
          xCard = cardTpl.clone();
        undefined != tmpC && xCard.css("font-size", tmpC + "pt");
        xCard.find(".featureName").text(xRecord.name);
        xCard
          .find(".featureLevel")
          .text(
            "Lvl. ".localize() + (xRecord.newLevel != xRecord.level ? xRecord.newLevel : xRecord.level)
          );
        xCard
          .find(".featureProgress")
          .css({ width: xRecord.progress - 1 + "%" })
          .css({ "background-color": xRecord.progressColor });
        xCard
          .find(".featureProgressGain")
          .css({ width: xRecord.progressGain + "%" })
          .css({ "background-color": xRecord.progressGainColor });
        xCard
          .find(".featureGainCaption")
          .text(0 < xRecord.xpGain ? "+" + Math.floor(xRecord.xpGain) : Math.floor(xRecord.xpGain));
        xRecord.cssClass && xCard.addClass(xRecord.cssClass);
        xRecord.newLevel != xRecord.level
          ? (xCard.find(".featureLevelUp").show(), xCard.css("font-weight", "bold"))
          : xCard.find(".featureLevelUp").hide();
        xCard.show();
        featuresContainer.append(xCard);
      }
      UI.createDraggable(featuresContainer);
      modalData
        .find(".okButton")
        .slideDown("fast")
        .click(function () {
          let message, j, tmpC2, member;

          Sound.click();
          game.flags.releasePlanningReady ||
            (applyXpGains && (applyXpGains(), (applyXpGains = null)),
            (game.flags.releasePlanningReady = true));
          game.flags.releaseDialogStage = "releasePlanning";
          if (0 < salaryRaises.length) {
            for (
              message =
                "Due to increase in experience the following staff have earned a raise:".localize() +
                "\n",
                j = 0;
              j < salaryRaises.length;
              j++
            )
              ((tmpC2 = salaryRaises[j]),
                (member = tmpC2.staff),
                (message =
                  message +
                  "{0}{1}: {2} + {3} = {4}".format(
                    4 == j ? "{n}" : "\n",
                    member.name,
                    UI.getShortNumberString(member.salary - tmpC2.value),
                    UI.getShortNumberString(tmpC2.value),
                    UI.getShortNumberString(member.salary)
                  )));
            company.notifications.push(
              new Notification("Salary increase".localize("heading"), message, {
                type: NotificationType.AutoPopup,
              })
            );
          }
          if (0 < lvl5Staff.length) {
            message = "Special training available for:".localize() + "\n";
            for (j = 0; j < lvl5Staff.length; j++)
              ((tmpC2 = lvl5Staff[j]), (message += "{0}{1}".format(4 == j ? "{n}" : "\n", tmpC2.name)));
            company.notifications.push(
              new Notification("Special training".localize("heading"), message, {
                type: NotificationType.AutoPopup,
              })
            );
          }
          UI.closeModal(function () {
            UI.showReleasePlanningDialog();
          });
        });
      modalData.find(".trashGameButton").fadeIn();
      modalData.find(".skipButton").hide();
    };
    if (skipAnimation) {
      finishReleaseGameAnimationsFn();
      return;
    }
    // Tween kết thúc: mở OK — bấm OK áp XP, gom thông báo tăng lương + special training
    // (tmpC trong handler: (1) record tăng lương → (2) nhân viên lvl 5), phát hành game.
    tmpM = createjs.Tween.get(featuresContainer)
      .wait(totalDelay)
      .call(function () {
        if (animationCompleted) return;
        animationCompleted = true;
        UI.createDraggable(featuresContainer);
        modalData
          .find(".okButton")
          .slideDown("fast")
          .click(function () {
            let message, j, tmpC, member;

            Sound.click();
            game.flags.releasePlanningReady ||
              (applyXpGains && (applyXpGains(), (applyXpGains = null)),
              (game.flags.releasePlanningReady = true));
            game.flags.releaseDialogStage = "releasePlanning";
            if (0 < salaryRaises.length) {
              for (
                message =
                  "Due to increase in experience the following staff have earned a raise:".localize() +
                  "\n",
                  j = 0;
                j < salaryRaises.length;
                j++
              )
                ((tmpC = salaryRaises[j]),
                  (member = tmpC.staff),
                  (message =
                    message +
                    "{0}{1}: {2} + {3} = {4}".format(
                      4 == j ? "{n}" : "\n",
                      member.name,
                      UI.getShortNumberString(member.salary - tmpC.value),
                      UI.getShortNumberString(tmpC.value),
                      UI.getShortNumberString(member.salary)
                    )));
              company.notifications.push(
                new Notification("Salary increase".localize("heading"), message, {
                  type: NotificationType.AutoPopup,
                })
              );
            }
            if (0 < lvl5Staff.length) {
              message = "Special training available for:".localize() + "\n";
              for (j = 0; j < lvl5Staff.length; j++)
                ((tmpC = lvl5Staff[j]), (message += "{0}{1}".format(4 == j ? "{n}" : "\n", tmpC.name)));
              company.notifications.push(
                new Notification("Special training".localize("heading"), message, {
                  type: NotificationType.AutoPopup,
                })
              );
            }
            UI.closeModal(function () {
              UI.showReleasePlanningDialog();
            });
          });
        modalData.find(".trashGameButton").fadeIn();
        modalData.find(".skipButton").hide();
        $(window).off("click", speedUpAnimations);
        activeTweens = [];
        tweenSpeedFactor = 1;
      });
    activeTweens.push(tmpM);
  };
  // Vứt game (nút thùng rác): hộp xác nhận — đồng ý thì VẪN áp XP rồi General.trashGame.
  UI.trashGameClick = function () {
    Sound.click();
    const dialog = $("#trashGameConfirmationDialog");
    dialog.find(".cancelActionButton").clickExclOnce(function () {
      Sound.click();
      dialog.dialog("close");
    });
    dialog.find(".confirmActionButton").clickExclOnce(function () {
      Sound.click();
      (GameManager.company.currentGame && GameManager.company.currentGame.flags.releasePlanningReady) ||
        (applyXpGains && (applyXpGains(), (applyXpGains = null)));
      dialog.dialog("close");
      UI.closeModal(function () {
        General.trashGame(GameManager.company);
      });
    });
    dialog.gdDialog({ popout: true, close: true });
  };
})();
