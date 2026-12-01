/* ============================================================
 * UI/DEVELOP — GAME DEFINITION (dialog "Game Concept" #gameDefinition)
 * ------------------------------------------------------------
 * Dialog định nghĩa game mới, 2 màn hình:
 *   - Màn 1: tên game, Topic / Genre / Genre phụ, nền tảng, engine,
 *     cỡ game (small-medium-large-AAA), đối tượng (Y/E/M), cờ MMO.
 *   - Màn 2: chọn feature theo category (radio theo group) + chi phí.
 * Định nghĩa luôn 2 widget dùng chung toàn UI: UI.maxFont (co chữ vừa
 * khung) và UI._updateFeatureListContainer (features.js màn dev cũng gọi).
 *
 * Điểm hành vi đáng chú ý (giữ nguyên 1:1):
 *   - updateComboHint GÁN topic/genre/secondGenre vào currentGame ngay khi
 *     đổi lựa chọn — side effect ẩn trong hàm "chỉ hiển thị hint".
 *   - Ô tên game giữ focus liên tục 60 giây → achievement writersBlock.
 *   - closeGameDefinition gán game.features = THAM CHIẾU mảng module-level
 *     selectedFeatures (không copy).
 *   - Các lời gọi UI.maxFont trong file này ĐÚNG thứ tự đối số (khác 5 lời
 *     gọi đảo đối số thành no-op bên features.js).
 * ============================================================ */

import { UI } from "../init.js";
import { WorkstationService } from "../../../domain/workstation/workstation-service.js";
import { GameManager } from "../../../core/game-manager.js";
import { Sound } from "../../../core/sound.js";
import { PlatformShim } from "../../../core/platform-shim.js";
import { GameGenre } from "../../../domain/models/game-genre.js";
import { General } from "../../../domain/simulation/general.js";
import { Knowledge } from "../../../domain/simulation/knowledge.js";
import { Platforms } from "../../../domain/content/platforms.js";
import { Missions } from "../../../domain/simulation/missions.js";
import { GameFlags } from "../../../boot/game-flags.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  let writersBlockTimer,
    attachWritersBlockWatch,
    showFeatureScreen,
    getRatingLabel,
    getGameSizeBaseCost,
    getGameSizeFromButton,
    applyConceptFlags;

  // definitionConfirmed: !0 khi người chơi bấm OK chốt định nghĩa — onClose
  // dựa vào cờ này để biết có phải hủy giữa chừng (gameDefinitionCancelled).
  // initialGameTitle: tên game tại lúc mở dialog — so sánh lúc đóng để set
  // cờ hasCustomName.
  let definitionConfirmed = false,
    initialGameTitle;
  UI.updateWorkstationProjectWarning ||
    (UI.updateWorkstationProjectWarning = function (container, game, selectedFeatures, workItems) {
      if (
        !container ||
        !container.find ||
        "undefined" == typeof WorkstationService ||
        !WorkstationService.getProjectHardwareWarnings
      )
        return [];
      const warningEl = container.find(".workstationProjectWarning");
      if (0 === warningEl.length) return [];
      const warnings = WorkstationService.getProjectHardwareWarnings(
        GameManager.company,
        game || GameManager.company.currentGame,
        selectedFeatures,
        workItems
      );
      if (warnings.length) {
        warningEl.text(warnings[0].message);
        warningEl.addClass("showState");
      } else {
        warningEl.text("");
        warningEl.removeClass("showState");
      }
      return warnings;
    });
  /* Wrapper mở dialog từ notification "bắt đầu game mới".
   * notification: notification đang active; onClosed: callback chuyển tiếp
   * (chỉ truyền lại khi gọi đệ quy, thân hàm không dùng trực tiếp);
   * skipSequelPicker: !0 = bỏ qua bước chọn game gốc làm sequel (nhánh đệ
   * quy sau khi người chơi đã chọn xong từ lịch sử game). */
  UI._showGameDefinition = function (notification, onClosed, skipSequelPicker) {
    if (!skipSequelPicker && GameManager.flags.selectGameActive) {
      // Luồng sequel/expansion pack: mở lịch sử game cho người chơi chọn
      // game gốc; gameIdAtOpen chống race khi load game khác giữa chừng.
      const gameIdAtOpen = GameManager.gameId;
      UI.showGameHistory(function () {
        if (gameIdAtOpen == GameManager.gameId)
          if (((GameManager.flags.selectGameActive = false), GameManager.flags.selectedGameId)) {
            const sequelGameId = GameManager.flags.selectedGameId,
              currentGame = GameManager.company.currentGame,
              sequelSource = GameManager.company.getGameById(sequelGameId);
            currentGame.sequelTo = sequelGameId;
            currentGame.genre = sequelSource.genre;
            currentGame.secondGenre = sequelSource.secondGenre;
            currentGame.topic = sequelSource.topic;
            currentGame.targetAudience = sequelSource.targetAudience;
            currentGame.gameSize = sequelSource.gameSize;
            // Expansion pack: khoá topic/genre/platform/đối tượng/MMO theo game gốc.
            GameManager.flags.createPack &&
              (currentGame.flags.lockedSettings || (currentGame.flags.lockedSettings = {}),
              (currentGame.flags.lockedSettings.topic = true),
              (currentGame.flags.lockedSettings.genre = true),
              (currentGame.flags.lockedSettings.platform = true),
              (currentGame.flags.lockedSettings.targetAudience = true),
              currentGame.secondGenre && (currentGame.flags.lockedSettings.secondGenre = true),
              (currentGame.flags.lockedSettings.mmo = true),
              (currentGame.flags.mmo = true),
              (currentGame.platforms = sequelSource.platforms.slice()));
            GameManager.flags.selectedGameId = null;
            UI._showGameDefinition(notification, onClosed, true);
          } else
            (GameManager.removeFromActiveNotifications(notification),
              GameManager.gameDefinitionCancelled());
      }, true);
    } else
      UI.showGameDefinition(GameManager.company, {
        close: true,
        disableCheckForNotifications: true,
        onOpen: function () {
          let tmpB, tmpC;

          // Khôi phục các lựa chọn đã có sẵn trên currentGame lên dialog
          // (mở lại giữa chừng / sequel đã copy sẵn lựa chọn).
          // tmpA: (1) currentGame → (2) cờ mmo.
          // tmpB: (1) genre phụ → (2) modalData → (3) chuỗi cỡ game → (4) nút MMO.
          // tmpC: (1) chuỗi đối tượng → (2) element rating khớp → (3) modalData.
          let tmpA = GameManager.company.currentGame;
          tmpA.topic && UI._selectTopic(tmpA.topic.name);
          tmpB = tmpA.secondGenre;
          tmpA.genre
            ? UI._selectGenre(tmpA.genre.name)
            : tmpA.secondGenre ||
              $(".simplemodal-data")
                .find("#pickSecondGenreButton")
                .addClass("selectorButtonInactive windowStepActionButtonDisabled")
                .removeClass("selectorButton windowStepActionButton");
          tmpB && UI._selectGenre(tmpB.name, 2);
          UI._updatePickPlatformButtonStates(tmpA);
          if (tmpA.targetAudience) {
            ((tmpC = tmpA.targetAudience), (tmpB = $(".simplemodal-data")));
            tmpB.find(".rating").removeClass("selected");
            tmpC = tmpB.find(
              "young" === tmpC ? ".ratingY" : "mature" === tmpC ? ".ratingM" : ".ratingE"
            );
            tmpC.addClass("selected");
            tmpC.hasClass("rating") && tmpB.find(".ratingLabel").text(getRatingLabel(tmpC));
          }
          tmpA.gameSize &&
            ((tmpB = tmpA.gameSize),
            (tmpC = $(".simplemodal-data")),
            tmpC.find(".gameSizeButton").removeClass("selected"),
            tmpC
              .find(
                "small" === tmpB
                  ? ".gameSizeSmall"
                  : "medium" === tmpB
                    ? ".gameSizeMedium"
                    : "large" === tmpB
                      ? ".gameSizeLarge"
                      : ".gameSizeAAA"
              )
              .addClass("selected"));
          // QUIRK: đã vào nhánh này thì flags.mmo truthy nên "tmpA &&" cuối luôn
          // đúng — cặp removeClass + addClass luôn chạy đủ.
          tmpA.flags.mmo &&
            ((tmpA = tmpA.flags.mmo),
            (tmpB = $(".simplemodal-data").find(".gameGenreMMO")),
            tmpB.removeClass("selected"),
            tmpA && tmpB.addClass("selected"));
          UI._updateGameDefinitionCost();
          UI._updateGameDefinitionNextButtonEnabled();
        },
        // QUIRK: cả 2 nhánh đều removeFromActiveNotifications — chỉ khác nhánh
        // hủy gọi thêm gameDefinitionCancelled.
        onClose: function () {
          writersBlockTimer && (clearInterval(writersBlockTimer), (writersBlockTimer = undefined));
          definitionConfirmed
            ? GameManager.removeFromActiveNotifications(notification)
            : (GameManager.removeFromActiveNotifications(notification),
              GameManager.gameDefinitionCancelled());
        },
      });
  };
  // writersBlockTimer: id setInterval theo dõi achievement writersBlock
  // (0 / void 0 = không chạy). attachWritersBlockWatch: gắn vào ô tên game —
  // giữ focus liên tục từ 60 giây (6E4 ms, check mỗi giây) thì mở achievement.
  ((writersBlockTimer = 0),
    (attachWritersBlockWatch = function (titleField) {
      let focusedAt;
      titleField.focus(function () {
        writersBlockTimer && clearInterval(writersBlockTimer);
        focusedAt = Date.now();
        writersBlockTimer = setInterval(function () {
          focusedAt &&
            6e4 <= Date.now() - focusedAt &&
            (runtimeGlobals.Achievements.activate(runtimeGlobals.Achievements.writersBlock),
            GameManager.checkAchievements(),
            clearInterval(writersBlockTimer));
        }, 1e3);
      });
      titleField.blur(function () {
        clearInterval(writersBlockTimer);
        writersBlockTimer = 0;
      });
    }));
  /* Dựng nội dung màn 1 của #gameDefinition rồi mở modal.
   * company: công ty hiện tại; options: option chuyển cho showModalContent
   * (close / onOpen / onClose... — _showGameDefinition truyền vào). */
  UI.showGameDefinition = function (company, options) {
    const currentGame = company.currentGame;
    $(".selectionOverlayContainer").hide();
    const contentContainer = $(".gameDefinitionContent");
    contentContainer.empty();
    const content = $("#gameDefinitionContentTemplate").clone();
    content.find("#gameTitle").attr("value", company.currentGame.title);
    initialGameTitle = company.currentGame.title;
    attachWritersBlockWatch(content.find("#gameTitle"));
    content.find(".pickTopicButton").clickExcl(function () {
      UI.pickTopicClick();
    });
    content.find("#pickGenreButton").clickExcl(function () {
      UI.pickGenreClick();
    });
    content.find("#pickSecondGenreButton").clickExcl(function () {
      UI.pickSecondGenreClick();
    });
    content.find(".pickPlatformButton").clickExcl(function () {
      UI.pickPlatformClick($(this));
    });
    content.find(".pickEngineButton").clickExcl(function () {
      UI.pickEngineClick();
    });
    // Ẩn các lựa chọn chưa mở khóa theo tiến trình công ty.
    company.canDevelopMediumGames()
      ? (company.canDevelopLargeGames() || content.find(".gameSizeLarge").hide(),
        company.canDevelopAAAGames() || content.find(".gameSizeAAA").hide())
      : content.find("#gameSizeGroup").hide();
    company.canDevelopMMOGames() || content.find(".gameGenreMMO").hide();
    company.canUseMultiGenre()
      ? (content
          .find("#pickSecondGenreButton")
          .css("margin-left", "2.5px")
          .css("margin-right", "2.5px")
          .css("width", "145px"),
        content
          .find("#pickGenreButton")
          .css("margin-left", "2.5px")
          .css("margin-right", "2.5px")
          .css("width", "145px"))
      : content.find("#pickSecondGenreButton").hide();
    company.canDevelopMultiPlatform()
      ? content
          .find(".pickPlatformButton")
          .css("margin-left", "2.5px")
          .css("margin-right", "2.5px")
          .css("width", "145px")
      : content.find(".pickPlatformButton").slice(1).hide();
    company.canSetTargetAudience() || content.find("#targetRating").hide();
    // Click chung cho các nút chọn phẳng (rating / cỡ game / MMO) — tôn trọng
    // lockedSettings của expansion pack; MMO là toggle, còn lại chọn-một.
    content.find(".gameDefSelection").clickExcl(function () {
      Sound.click();
      const clicked = $(this);
      if (!(
        (clicked.hasClass("rating") &&
          currentGame.flags.lockedSettings &&
          currentGame.flags.lockedSettings.targetAudience) ||
        (clicked.hasClass("gameSizeButton") &&
          currentGame.flags.lockedSettings &&
          currentGame.flags.lockedSettings.gameSize)
      )) {
        if (clicked.hasClass("gameGenreMMO")) {
          if (currentGame.flags.lockedSettings && currentGame.flags.lockedSettings.mmo) return;
          clicked.hasClass("selected") ? clicked.removeClass("selected") : clicked.addClass("selected");
        } else
          (clicked.parent().find(".gameDefSelection").removeClass("selected"),
            clicked.addClass("selected"),
            clicked.hasClass("rating")
              ? content.find(".ratingLabel").text(getRatingLabel(clicked))
              : clicked.hasClass("gameSizeButton") &&
                (currentGame.gameSize = getGameSizeFromButton(
                  content.find(".gameSizeButton.selected")
                )));
        UI._updateGameDefinitionCost();
        UI._updateGameDefinitionNextButtonEnabled();
      }
    });
    content.find(".windowCostLabel").hide();
    0 === company.engines.length
      ? content.find(".pickEngineButtonWrapper").hide()
      : content.find(".pickEngineButtonWrapper").show();
    // tmpM: (1) cờ "đang làm sequel" → (2) game gốc của sequel. Nếu game gốc
    // không còn (null) thì gỡ sequelTo và trả tiêu đề về "Game Concept".
    let tmpM = null != GameManager.company.currentGame.sequelTo,
      screenTitle = $("#gameDefinition").find(".dialogScreen1Title");
    tmpM
      ? ((tmpM = GameManager.company.getGameById(GameManager.company.currentGame.sequelTo)),
        null === tmpM
          ? ((GameManager.company.currentGame.sequelTo = null),
            screenTitle.removeClass("smallerWindowTitle").text("Game Concept".localize()))
          : screenTitle
              .addClass("smallerWindowTitle")
              .text("Sequel to {0}".localize().format(tmpM.title)))
      : screenTitle.removeClass("smallerWindowTitle").text("Game Concept".localize());
    // Nút Next mặc định chỉ rung (chưa hợp lệ); _updateGameDefinitionNextButtonEnabled
    // sẽ rebind handler thật khi đủ điều kiện.
    $("#gameDefinition")
      .find(".dialogNextButton")
      .clickExcl(function () {
        $("#gameDefinition").find(".dialogNextButton").effect("shake", { times: 2, distance: 5 }, 50);
      });
    const graphicTypeIds = runtimeGlobals.Research.getAllItems()
      .filter((item) => {
        return "graphic-type" === item.group;
      })
      .map((item) => {
        return item.id;
      });
    // Back từ màn 2: chỉ persist lựa chọn graphic-type rồi trượt về màn 1.
    $("#gameDefinition")
      .find(".dialogBackButton")
      .clickExcl(function () {
        Sound.click();
        UI._saveSelectedGameFeatureSettings(function (featureId) {
          return -1 != graphicTypeIds.indexOf(featureId);
        });
        $("#gameDefinition").find(".dialogScreen1").transition({ "margin-left": 0 });
        $("#gameDefinition").find(".dialogScreen2").transition({ "margin-left": "100%" });
      });
    definitionConfirmed = false;
    // execUnsafeLocalFunction: WinJS cho phép chèn HTML động. Sau khi gắn
    // content, co chữ 8 nút lựa chọn về tối đa 18pt (thứ tự đối số ĐÚNG).
    PlatformShim.execUnsafeLocalFunction(function () {
      contentContainer.append(content);
      let fitTarget = contentContainer.find(".gameSizeSmall");
      UI.maxFont(undefined, fitTarget, 18);
      fitTarget = contentContainer.find(".gameSizeMedium");
      UI.maxFont(undefined, fitTarget, 18);
      fitTarget = contentContainer.find(".gameSizeLarge");
      UI.maxFont(undefined, fitTarget, 18);
      fitTarget = contentContainer.find(".gameSizeAAA");
      UI.maxFont(undefined, fitTarget, 18);
      fitTarget = contentContainer.find("#pickSecondGenreButton");
      UI.maxFont(undefined, fitTarget, 18);
      fitTarget = contentContainer.find("#pickGenreButton");
      UI.maxFont(undefined, fitTarget, 18);
      fitTarget = contentContainer.find(".pickEngineButton");
      UI.maxFont(undefined, fitTarget, 18);
      fitTarget = contentContainer.find(".pickTopicButton");
      UI.maxFont(undefined, fitTarget, 18);
      UI.showModalContent("#gameDefinition", options);
    });
  };
  // Đọc lựa chọn hiện tại từ TEXT các nút trên dialog (nguồn sự thật là DOM,
  // không phải state) rồi tra ngược về object tương ứng.
  const getSelectedTopic = function () {
      let text = $(".simplemodal-data").find(".pickTopicButton").text();
      text && (text = text.trim());
      return GameManager.company.topics.first(function (topic) {
        return topic.name == text;
      });
    },
    getSelectedGenre = function () {
      const text = $(".simplemodal-data").find("#pickGenreButton").text();
      return GameGenre.getAll().first(function (genre) {
        return genre.name == text;
      });
    },
    getSelectedSecondGenre = function () {
      const text = $(".simplemodal-data").find("#pickSecondGenreButton").text();
      return GameGenre.getAll().first(function (genre) {
        return genre.name == text;
      });
    },
    getSelectedEngine = function () {
      const text = $(".simplemodal-data").find(".pickEngineButton").get(0).innerText;
      return GameManager.company.engines.first(function (engine) {
        return engine.name ? engine.name.trim() == text.trim() : false;
      });
    };
  /* Tính + hiển thị chi phí phát triển dự kiến; trả về số tiền
   * (closeGameDefinition dùng làm game.costs). Công thức: giá nền theo cỡ
   * game + tổng developmentCosts các platform × hệ số đa nền tảng + chi phí
   * feature mới; chọn MMO thì nhân 4. */
  UI._updateGameDefinitionCost = function () {
    // tmpA: (1) modalData → (2) label chi phí .windowCostLabel.
    let tmpA = $(".simplemodal-data"),
      currentGame = GameManager.company.currentGame,
      cost;
    cost = 0 + getGameSizeBaseCost(getGameSizeFromButton(tmpA.find(".gameSizeButton.selected")));
    currentGame &&
      0 < currentGame.platforms.length &&
      ((cost += currentGame.platforms.sum(function (platform) {
        return platform ? platform.developmentCosts : 0;
      })),
      (cost *= General.getMultiPlatformCostFactor(currentGame)),
      (cost += UI._getGameFeatureCosts()));
    tmpA.find(".gameGenreMMO").hasClass("selected") && (cost *= 4);
    tmpA = tmpA.find(".windowCostLabel");
    UI.maxFont(undefined, tmpA, 20, "Cost: {0}".localize().format(UI.getShortNumberString(cost)));
    tmpA.fadeIn();
    return cost;
  };
  /* Cập nhật hint combo topic+genre (khi bật hint và đã có knowledge).
   * QUIRK: hàm "hiển thị hint" nhưng GÁN LUÔN topic / genre / genre phụ đang
   * chọn vào currentGame — state đổi ngay mỗi lần đổi lựa chọn trên màn 1. */
  const updateComboHint = function (tmpA) {
    // tmpA: (1) modalData (tự tra nếu không truyền) → (2) element .comboHint.
    tmpA || (tmpA = $(".simplemodal-data"));
    if (getSelectedTopic() && getSelectedGenre()) {
      const currentGame = GameManager.company.currentGame;
      currentGame.topic = getSelectedTopic();
      currentGame.genre = getSelectedGenre();
      currentGame.secondGenre = getSelectedSecondGenre();
      GameManager.areHintsEnabled() && Knowledge.hasComboKnowledge(GameManager.company, currentGame)
        ? ((tmpA = tmpA.find(".comboHint")),
          tmpA.text("{0} combo".localize().format(Knowledge.getComboHintText(currentGame))),
          UI.maxFont(undefined, tmpA, 14))
        : tmpA.find(".comboHint").text("");
    }
  };
  /* Bật/tắt nút Next màn 1 + hiện cảnh báo (platform không hỗ trợ cỡ game,
   * MMO phải từ large, engine thiếu mmoSupport). Hợp lệ = topic + genre +
   * ít nhất 1 platform và không có cảnh báo; khi hợp lệ thì preload luôn
   * màn 2 (showFeatureScreen) ngoài việc rebind nút Next. */
  UI._updateGameDefinitionNextButtonEnabled = function () {
    // tmpA: (1) modalData → (2) element cảnh báo .gameDefinitionWarningText.
    // tmpC: (1) currentGame → (2) ds platform không hỗ trợ cỡ đã chọn → (3) engine đã chọn.
    // tmpF: (1) cờ đủ-điều-kiện → (2) cỡ chữ cảnh báo, rồi !1 để chặn Next.
    // tmpM: (1) chuỗi cảnh báo "" → (2) platform vi phạm đầu tiên → (3) chuỗi cảnh báo.
    let tmpA = $(".simplemodal-data"),
      nextButton = tmpA.find(".dialogNextButton");
    UI.maxFont(undefined, tmpA.find(".windowMainActionButton"), 22);
    if (0 !== nextButton.length) {
      let tmpC = GameManager.company.currentGame,
        tmpF = getSelectedTopic() && 0 < tmpC.platforms.length && getSelectedGenre();
      updateComboHint(tmpA);
      let tmpM = "",
        selectedSize = getGameSizeFromButton(tmpA.find(".gameSizeButton.selected"));
      selectedSize &&
        "small" != selectedSize &&
        ((tmpC = tmpC.platforms.filter((platform) => {
          return !Platforms.doesPlatformSupportGameSize(platform, selectedSize);
        })),
        0 < tmpC.length &&
          ((tmpM = tmpC.first()),
          (tmpM = "{0} does not support {1} games!"
            .localize("{0} platform, {1} game size")
            .format(tmpM.name, General.getGameSizeLabel(selectedSize)))));
      tmpA.find(".gameGenreMMO").hasClass("selected") &&
        "large" != selectedSize &&
        "aaa" != selectedSize &&
        (tmpM = "MMO's cannot be small or medium.".localize());
      // Check engine-thiếu-mmoSupport chỉ chạy khi chưa có cảnh báo nào khác.
      0 == tmpM.length &&
        (tmpC = getSelectedEngine()) &&
        tmpA.find(".gameGenreMMO").hasClass("selected") &&
        !tmpC.parts.some((part) => {
          return "mmoSupport" === part.id;
        }) &&
        (tmpM = "Engine does not support MMO.".localize());
      tmpA = tmpA.find(".gameDefinitionWarningText");
      0 < tmpM.length
        ? ((tmpF = UI._getMaxFontSize(
            "{0}pt {1}",
            UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
            16,
            8,
            380,
            40,
            [tmpM]
          )),
          tmpA.css("font-size", tmpF + "pt"),
          tmpA.text(tmpM).fadeIn().effect("pulsate", { times: 3 }),
          (tmpF = false))
        : tmpA.fadeOut();
      tmpF
        ? (nextButton.clickExcl(function () {
            Sound.click();
            PlatformShim.execUnsafeLocalFunction(function () {
              showFeatureScreen();
            });
            $("#gameDefinition").find(".dialogScreen1").transition({ "margin-left": "-200%" });
            $("#gameDefinition").find(".dialogScreen2").transition({ "margin-left": 0 });
          }),
          nextButton.removeClass("baseButton").addClass("selectorButton").addClass("orangeButton"),
          PlatformShim.execUnsafeLocalFunction(function () {
            showFeatureScreen();
          }))
        : nextButton
            .removeClass("selectorButton")
            .removeClass("orangeButton")
            .addClass("baseButton")
            .addClass("disabledButton")
            .clickExcl(function () {
              nextButton.effect("shake", { times: 2, distance: 5 }, 50);
            });
    }
  };
  // selectedFeatures: feature đang chọn trên màn 2 — mảng module-level dùng
  // chung; closeGameDefinition gán THẲNG tham chiếu này vào game.features.
  let selectedFeatures = [];
  UI._getSelectedFeatures = function () {
    return selectedFeatures;
  };
  // Chi phí feature: chỉ tính feature CHƯA có sẵn trong game — sequel /
  // expansion pack mang theo feature cũ thì không tính lại tiền.
  UI._getGameFeatureCosts = function () {
    if (!selectedFeatures || 0 == selectedFeatures.length) return 0;
    const existingFeatures = GameManager.company.currentGame.features;
    return (existingFeatures ? selectedFeatures.except(existingFeatures) : selectedFeatures).sum(
      function (feature) {
        return runtimeGlobals.Research.getDevCost(
          feature,
          GameManager.company.currentGame,
          selectedFeatures
        );
      }
    );
  };
  // Tạo element 1 feature trong danh sách chọn (kèm hint hiệu ứng nếu là
  // skill training). unusedCategory được truyền (chuỗi category) nhưng thân
  // hàm không dùng.
  UI.generateFeatureElement = function (feature, unusedCategory) {
    const el = $("#selectableGameFeatureItem").clone();
    el.attr("feature-id", feature.id);
    GameManager.areHintsEnabled() &&
      feature.isSkillTraining &&
      el.append(
        $(
          '<div style="font-size:12pt;"><span>{0}</span>{1}</div>'.format(
            "Effect: ".localize(),
            Knowledge.getTrainingKnowledgeHtml(feature)
          )
        )
      );
    el.enableActiveClassOnClick();
    return el;
  };
  // Chuẩn bị màn 2: đổ danh sách feature (lọc: có techLevel hoặc thuộc
  // "Special Items" / "DRM", sắp theo techLevel) + cập nhật chi phí, rồi
  // trượt panel feature ra.
  showFeatureScreen = function () {
    const stage4Categories = Missions.Stage4Missions.map((mission) => {
      return mission.id;
    });
    UI._updateFeatureListContainer(
      {
        filter: function (feature) {
          return (
            (undefined != feature.techLevel ||
              "Special Items" === feature.category ||
              "DRM" == feature.category) &&
            -1 == stage4Categories.indexOf(feature.category)
          );
        },
      },
      true
    );
    UI._updateGameDefinitionCost();
    UI.updateWorkstationProjectWarning(
      $(".simplemodal-data"),
      GameManager.company.currentGame,
      UI._getSelectedFeatures(),
      null
    );
    const panel = $(".simplemodal-data").find(".featureSelectionPanel");
    panel.hasClass("featureSelectionPanelHiddenState") &&
      (panel.removeClass("featureSelectionPanelHiddenState"),
      panel.addClass("featureSelectionShowState"));
  };
  /* Co chữ trong element về cỡ lớn nhất vừa khung rồi thay nội dung bằng
   * <span> đã set font-size — API public dùng khắp UI.
   *   tmpA: (1) font weight tiền tố ("bolder"...) → (2) cỡ chữ tính được (pt).
   *   element: jQuery đích.
   *   tmpC: (1) cỡ chữ tối đa → (2) thẻ <span> kết quả.
   *   text: chuỗi cần fit (mặc định innerText hiện tại của element).
   *   useFullSize: !0 = đo theo width/height đầy đủ; mặc định trừ 11px đệm.
   * Guard đầu hàm (element rỗng / text rỗng → no-op) chính là lý do 5 lời
   * gọi đảo đối số bên features.js không lỗi mà chỉ lặng lẽ không làm gì. */
  UI.maxFont = function (tmpA, element, tmpC, text, useFullSize) {
    undefined != element &&
      0 < element.length &&
      ((text = text ? text : element[0].innerText),
      undefined != text &&
        0 < text.length &&
        ((text = text.trim()),
        (tmpA = UI._getMaxFontSize(
          tmpA ? tmpA + " {0}pt {1}" : "{0}pt {1}",
          UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
          tmpC,
          4,
          useFullSize ? element.width() : element.width() - 11,
          useFullSize ? element.height() : element.height() - 11,
          [text]
        )),
        (tmpC = $("<span>{0}</span>".format(text))),
        tmpC.css("font-size", tmpA + "pt"),
        element.empty().append(tmpC)));
  };
  /* Đổ danh sách feature vào .featureSelectionContainer (màn 2 dialog này
   * VÀ dialog chọn feature theo stage bên features.js đều gọi).
   * options: { readOnly, categories, filter, onChange }; sortByTechLevel:
   * !0 = sắp theo techLevel tăng dần. Trả về số feature đã hiển thị.
   * Feature cùng .group là radio (chọn cái này bỏ cái kia); graphic-type
   * không thể bỏ chọn — luôn phải có đúng 1. */
  UI._updateFeatureListContainer = function (options, sortByTechLevel) {
    let tmpF, featureContainer, currentGame, tmpU, tmpG;

    let opts = options;
    opts || (opts = { readOnly: false });
    let onChange = opts.onChange;
    onChange ||
      (onChange = function () {
        UI._updateGameDefinitionCost();
      });
    // tmpF: (1) modalData → (2) danh sách feature khả dụng đã lọc.
    tmpF = $(".simplemodal-data");
    UI.maxFont("bolder", tmpF.find(".dialogScreen1Title"), 34);
    UI.maxFont("bolder", tmpF.find(".dialogScreen2Title"), 34);
    ((featureContainer = tmpF.find(".featureSelectionContainer")),
      (currentGame = GameManager.company.currentGame),
      (tmpF = GameManager.getAvailableGameFeatures(currentGame.engine)
        .filter((feature) => {
          return !feature.canUse || feature.canUse(currentGame);
        })
        .groupBy(function (feature) {
          return feature.category;
        })));
    featureContainer.empty();
    selectedFeatures = [];
    // tmpL: (1) category cuối đã render (null) → (2) heading clone → (3) chuỗi category.
    // toggleFeature(el, feature): chọn/bỏ chọn — trong đó
    //   tmpC: (1) selector class radio cùng group → (2) ds feature cùng group đang chọn.
    let tmpL = null,
      radioGroups = [],
      toggleFeature = function (el, feature) {
        let tmpC, i;
        if (el.hasClass("selectedFeature"))
          "graphic-type" !== feature.group &&
            (el.removeClass("selectedFeature"), selectedFeatures.remove(feature), onChange());
        else {
          if (feature.group) {
            tmpC = ".radioButton" + radioGroups.indexOf(feature.group);
            featureContainer.find(tmpC).removeClass("selectedFeature");
            for (
              tmpC = selectedFeatures.filter((chosenFeature) => {
                return chosenFeature.group === feature.group;
              }),
                i = 0;
              i < tmpC.length;
              i++
            )
              selectedFeatures.remove(tmpC[i]);
          }
          el.addClass("selectedFeature");
          selectedFeatures.push(feature);
          onChange();
        }
      };
    opts.categories &&
      0 < opts.categories.length &&
      (tmpF = tmpF.filter((feature) => {
        return -1 != opts.categories.indexOf(feature.category);
      }));
    opts.filter && (tmpF = tmpF.filter(opts.filter));
    const headingTemplate = $("#featureCategoryHeading");
    sortByTechLevel &&
      (tmpF = tmpF.slice().sort((left, right) => {
        return left.techLevel - right.techLevel;
      }));
    for (let i = 0; i < tmpF.length; i++) {
      let feature = tmpF[i];
      // Sang category mới → chèn heading (ưu tiên tên mission trùng id category).
      if (feature.category != tmpL) {
        tmpL = headingTemplate.clone();
        tmpL.removeAttr("id");
        tmpU = Missions.getMissionWithId(feature.category);
        tmpU && tmpL.attr("mission-id", tmpU.id);
        tmpL.text(tmpU ? tmpU.name : feature.categoryDisplayName);
        featureContainer.append(tmpL);
        tmpL = feature.category;
      }
      // tmpU: (1) mission của category → (2) element feature vừa tạo.
      // tmpG: (1) ds feature có sẵn của game → (2) chi phí dev (0 nếu đã có,
      //       nhãn không kèm giá) → (3) nhãn hiển thị → (4) tên class radio.
      ((tmpU = UI.generateFeatureElement(feature, tmpL)),
        (tmpG = GameManager.company.currentGame.features),
        (tmpG = (tmpG =
          tmpG && -1 != tmpG.indexOf(feature)
            ? 0
            : runtimeGlobals.Research.getDevCost(feature, GameManager.company.currentGame))
          ? "{0} ({1})".format(feature.name, UI.getShortNumberString(tmpG))
          : feature.name));
      tmpU.find(".featureContent").text(tmpG);
      feature.group &&
        (-1 == radioGroups.indexOf(feature.group) && radioGroups.push(feature.group),
        (tmpG = "radioButton" + radioGroups.indexOf(feature.group)),
        tmpU.addClass(tmpG));
      opts.readOnly ||
        (function (el, clickedFeature) {
          el.clickExcl(function () {
            Sound.click();
            toggleFeature(el, clickedFeature);
          });
        })(tmpU, feature);
      // Tự chọn lại: feature nằm trong uiSettings.selectedGameFeatures
      // (persist từ game trước), hoặc graphic-type ĐẦU TIÊN khi chưa có
      // graphic-type nào được chọn.
      featureContainer.append(tmpU);
      -1 != GameManager.uiSettings.selectedGameFeatures.indexOf(feature.id)
        ? toggleFeature(tmpU, feature)
        : "graphic-type" !== feature.group ||
          selectedFeatures.some((chosenFeature) => {
            return "graphic-type" === chosenFeature.group;
          }) ||
          toggleFeature(tmpU, feature);
    }
    UI.createDraggable(featureContainer);
    return tmpF.length;
  };
  /* Persist các feature đang chọn vào uiSettings.selectedGameFeatures —
   * chỉ những id thỏa predicate (vd nút Back chỉ lưu graphic-type). Gọi
   * không có predicate là lỗi lập trình (chỉ throw khi bật cờ ghg6). */
  UI._saveSelectedGameFeatureSettings = function (predicate) {
    if (predicate) {
      const keptIds = GameManager.uiSettings.selectedGameFeatures.filter((featureId) => {
        return !predicate(featureId);
      });
      GameManager.uiSettings.selectedGameFeatures = keptIds.concat(
        selectedFeatures
          .map((feature) => {
            return feature.id;
          })
          .filter((featureId) => {
            return predicate(featureId);
          })
      );
    } else if (GameFlags.ghg6) throw "unexpected method call";
  };
  // Đổi element rating đang chọn → nhãn localized (null nếu không khớp).
  ((getRatingLabel = function (ratingEl) {
    let label = null;
    ratingEl.hasClass("ratingY")
      ? (label = "Young".localize("audience category"))
      : ratingEl.hasClass("ratingE")
        ? (label = "Everyone".localize("audience category"))
        : ratingEl.hasClass("ratingM") && (label = "Mature".localize("audience category"));
    return label;
  }),
    // Giá nền theo cỡ game (small = 0).
    (getGameSizeBaseCost = function (gameSize) {
      switch (gameSize) {
        case "aaa":
          return 1e7;
        case "large":
          return 15e5;
        case "medium":
          return 15e4;
        default:
          return 0;
      }
    }),
    // Đổi nút cỡ game đang chọn → chuỗi cỡ (null nếu không có).
    (getGameSizeFromButton = function (buttonEl) {
      let size = null;
      buttonEl.hasClass("gameSizeSmall")
        ? (size = "small")
        : buttonEl.hasClass("gameSizeMedium")
          ? (size = "medium")
          : buttonEl.hasClass("gameSizeLarge")
            ? (size = "large")
            : buttonEl.hasClass("gameSizeAAA") && (size = "aaa");
      return size;
    }),
    /* Chốt các cờ khái niệm khi bấm OK: isNewBetterEngine (engine tech cao
     * hơn mọi game cũ), isNewCombination + researchFactor (bộ topic + genre
     * + genre phụ chưa từng làm), isNewTopic, usesSameEngineAsSequel /
     * hasBetterEngineThanSequel, hasCustomName (tên khác lúc mở dialog),
     * isExtensionPack. Xét trên cả gameLog lẫn trashedGames. */
    (applyConceptFlags = function () {
      // tmpA: (1) company → (2) toàn bộ game cũ (gameLog + trashedGames) → (3) cờ isNewTopic.
      let tmpA = GameManager.company,
        currentGame = tmpA.currentGame,
        sequelSource = null;
      currentGame.sequelTo && (sequelSource = tmpA.getGameById(currentGame.sequelTo));
      tmpA = tmpA.gameLog.concat(tmpA.trashedGames);
      currentGame.engine &&
        (currentGame.flags.isNewBetterEngine = !tmpA.some((pastGame) => {
          return pastGame.engine && pastGame.engine.techLevel >= currentGame.engine.techLevel;
        }));
      tmpA.some((pastGame) => {
        return (
          pastGame.secondGenre === currentGame.secondGenre &&
          pastGame.genre === currentGame.genre &&
          pastGame.topic === currentGame.topic
        );
      }) ||
        ((currentGame.researchFactor = runtimeGlobals.Research.FACTOR_FOR_NEW_COMBINATIONS),
        (currentGame.flags.isNewCombination = true));
      tmpA = !tmpA.some((pastGame) => {
        return pastGame.topic.id === currentGame.topic.id;
      });
      currentGame.flags.isNewTopic = tmpA;
      sequelSource &&
        (sequelSource.engine && currentGame.engine && sequelSource.engine.id === currentGame.engine.id
          ? (currentGame.flags.usesSameEngineAsSequel = true)
          : currentGame.engine &&
            (!sequelSource.engine || currentGame.engine.techLevel > sequelSource.engine.techLevel) &&
            (currentGame.flags.hasBetterEngineThanSequel = true));
      currentGame.flags.hasCustomName = currentGame.title != initialGameTitle;
      true === GameManager.flags.createPack && (currentGame.flags.isExtensionPack = true);
    }));
  /* OK màn 2: ghi mọi lựa chọn vào currentGame rồi đóng modal. Chỉ đóng khi
   * đủ topic + genre + ít nhất 1 platform; thiếu thì hàm kết thúc im lặng
   * (modal vẫn mở). */
  UI.closeGameDefinition = function () {
    Sound.click();
    // tmpF: 7 nghĩa nối tiếp — (1) giá trị ô tên → (2) element rating chọn →
    // (3) chuỗi cỡ game → (4) topic → (5) genre → (6) genre phụ → (7) engine.
    let currentGame = GameManager.company.currentGame,
      modalData = $(".simplemodal-data"),
      tmpF = modalData.find("#gameTitle")[0].value;
    currentGame.title = tmpF;
    tmpF = modalData.find(".rating.selected");
    currentGame.targetAudience = tmpF.hasClass("ratingY")
      ? "young"
      : !tmpF.hasClass("ratingE") && tmpF.hasClass("ratingM")
        ? "mature"
        : "everyone";
    tmpF = getGameSizeFromButton(modalData.find(".gameSizeButton.selected"));
    currentGame.gameSize = tmpF;
    if ((tmpF = getSelectedTopic()))
      if (((currentGame.topic = tmpF), (tmpF = getSelectedGenre()))) {
        currentGame.genre = tmpF;
        if ((tmpF = getSelectedSecondGenre())) currentGame.secondGenre = tmpF;
        // game.features nhận THAM CHIẾU mảng selectedFeatures (không copy);
        // flags.techLevel = trung bình techLevel các feature có techLevel.
        0 != currentGame.platforms.length &&
          ((tmpF = getSelectedEngine()),
          (currentGame.engine = tmpF),
          (currentGame.costs = UI._updateGameDefinitionCost()),
          (currentGame.features = selectedFeatures),
          (currentGame.flags.techLevel = currentGame.features
            .filter((feature) => {
              return undefined != feature.techLevel;
            })
            .average(function (feature) {
              return feature.techLevel;
            })),
          modalData.find(".gameGenreMMO").hasClass("selected") && (currentGame.flags.mmo = true),
          applyConceptFlags(),
          (definitionConfirmed = true),
          UI.closeModal(function () {
            runtimeGlobals.VisualsManager.gameStatusBar.updateGameName();
            runtimeGlobals.VisualsManager.gameStatusBar.updatePoints();
            runtimeGlobals.VisualsManager.gameStatusBar.progressBar.alpha = 0;
            GameManager.notifyIdleState();
          }));
      }
  };
})();
