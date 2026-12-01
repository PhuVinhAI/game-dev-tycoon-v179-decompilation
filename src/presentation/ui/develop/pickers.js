/**
 * Pickers — các overlay chọn trong hộp thoại game definition: Topic (lưới 3 cột,
 * topic chưa sở hữu hiện "?" khoá; chế độ "research" liệt kê topic nghiên cứu được),
 * Platform (sắp theo thị phần giảm dần, mua license tại chỗ, nút Remove cho slot phụ),
 * Genre / Second Genre (lưới 2 cột, genre trùng picker còn lại bị khoá), Engine
 * (mới nhất lên đầu) + các helper đo chữ (_getMaxFontSize dò giảm cỡ tới khi mọi
 * chuỗi lọt khung ×1.1).
 *
 * QUIRK GIỮ NGUYÊN (đại diện xác minh beautified 8406/8534):
 * - _getMaxFontSizeSimple truyền min size "2pt" (CHUỖI) vào _getMaxFontSize — so sánh
 *   `size != minSize` giữa số và chuỗi luôn true → cận dưới vô tác dụng.
 * - _updatePickPlatformButtonStates gọi canDevelopMultiPlatform() rồi VỨT kết quả.
 * - pickGenreClick gọi UI.createDraggable BÊN TRONG vòng for (mỗi genre một lần);
 *   bản Second Genre và Topic gọi một lần ngoài vòng.
 * - _selectGenre: bấm lại genre đang chọn chỉ reset NHÃN ("Pick Genre" +
 *   selectorButtonEmpty) nhưng ngay sau đó vẫn gán lại game.genre/secondGenre.
 * - setGamePlatform throw CHUỖI "unexpected platform length".
 * - pickTopicClick nhận tham số đa hình: chuỗi "research" / phần tử nút topic vừa
 *   bấm / undefined-falsy (mở overlay).
 */

import { UI } from "../init.js";
import { Sound } from "../../../core/sound.js";
import { GameManager } from "../../../core/game-manager.js";
import { PlatformShim } from "../../../core/platform-shim.js";
import { General } from "../../../domain/simulation/general.js";
import { Knowledge } from "../../../domain/simulation/knowledge.js";
import { Platforms } from "../../../domain/content/platforms.js";
import { GameGenre } from "../../../domain/models/game-genre.js";

(function () {
  // Cache cỡ chữ chung cho nút topic — tính một lần theo tên topic dài nhất.
  UI.pickTopicFontSize = undefined;
  UI._getMaxFontSizeSimple = function (text, startSize, maxWidth, maxHeight) {
    return (
      UI._getMaxFontSize(
        "{0}pt {1}",
        UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
        startSize,
        "2pt",
        maxWidth,
        maxHeight,
        [text]
      ) + "pt"
    );
  };
  // Dò giảm cỡ chữ: chuỗi nào đo (×1.1) tràn khung thì giảm 1pt và đo LẠI chuỗi đó
  // (i--) tới khi mọi chuỗi lọt hoặc chạm minSize.
  UI._getMaxFontSize = function (fontTemplate, fontFamily, size, minSize, maxWidth, maxHeight, texts) {
    for (
      let font = fontTemplate.format(size, fontFamily), i = 0;
      i < texts.length && size != minSize;
      i++
    ) {
      let probe = new createjs.Text(texts[i], font, "black");
      if (
        1.1 * probe.getMeasuredWidth() > maxWidth ||
        (0 < maxHeight && 1.1 * probe.getMeasuredHeight() > maxHeight)
      )
        ((size -= 1), (font = fontTemplate.format(size, fontFamily)), i--);
    }
    return size;
  };
  // Mở overlay chọn topic (clicked falsy) / chốt topic vừa bấm; "research" = chế độ
  // chọn topic để nghiên cứu (đảo điều kiện khả dụng).
  // Registers trong vòng dựng lưới:
  // tmpQ: (1) mảng tên topic đo font → (2) cờ "topic chọn được".
  // tmpU: (1) đã sở hữu topic → (2) cờ hiện "?" khoá.
  // tmpT: (1) topic đang được nghiên cứu → (2) url icon.
  // tmpR: (1) chuỗi HTML nút → (2) phần tử jQuery.
  UI.pickTopicClick = function (clicked) {
    Sound.click();
    const isResearch = "research" === clicked;
    if (!isResearch) {
      const game = GameManager.company.currentGame;
      if (game && game.flags.lockedSettings && game.flags.lockedSettings.topic) {
        $(".simplemodal-data")
          .find(".pickTopicButton")
          .parent(".centeredButtonWrapper")
          .effect("shake", { times: 2, distance: 5 }, 50);
        return;
      }
    }
    !isResearch && clicked
      ? UI._selectTopic($(clicked).find(".topicButtonText").text())
      : PlatformShim.execUnsafeLocalFunction(function () {
          let tmpQ, i, tmpU, tmpT, tmpR;

          const modalData = $(".simplemodal-data");
          modalData.find(".overlayTitle").text("Pick Topic".localize("heading"));
          const listContainer = modalData.find(".listContainer");
          listContainer.empty();
          let col = 0,
            row = 0,
            topics = General.getTopicOrder(GameManager.company),
            researchableTopics = isResearch
              ? General.getTopicsAvailableForResearch(GameManager.company)
              : [];
          topics = topics
            .filter((t) => {
              return -1 != GameManager.company.topics.indexOf(t);
            })
            .concat(
              topics.filter((t) => {
                return -1 == GameManager.company.topics.indexOf(t);
              })
            );
          if (undefined == UI.pickTopicFontSize) {
            for (tmpQ = [], i = 0; i < topics.length; i++) tmpQ.push(topics[i].name);
            UI.pickTopicFontSize = UI._getMaxFontSize(
              "{0}pt {1}",
              UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
              16,
              10,
              175,
              50,
              tmpQ
            );
          }
          for (i = 0; i < topics.length; i++) {
            let topic = topics[i];
            col++;
            3 < col && (row++, (col = 1));
            ((tmpU = -1 != GameManager.company.topics.indexOf(topic)),
              (tmpT =
                0 <
                GameManager.currentResearches.filter((research) => {
                  return research.topicId === topic.id;
                }).length),
              (tmpQ = isResearch ? !tmpU && !tmpT && -1 != researchableTopics.indexOf(topic) : tmpU),
              (tmpR =
                '<div class="pickTopicListButton selectorButton whiteButton"><img class="topicIcon" src="{{iconUrl}}"></img><span class="topicButtonText">{{name}}</span><div class="hints"></div></div>'));
            (tmpU = (isResearch && !tmpQ && !tmpU && !tmpT) || (!isResearch && !tmpQ))
              ? ((tmpR = tmpR.replace("{{name}}", "?")),
                (tmpR = tmpR.replace("{{iconUrl}}", "./images/topic icons/overlay_locked.png")))
              : ((tmpR = tmpR.replace("{{name}}", topic.name)),
                (tmpT = topic.iconUrl
                  ? topic.iconUrl
                  : "./images/topic icons/icon_topic_{0}.png".format(topic.id.toLowerCase())),
                (tmpR = tmpR.replace("{{iconUrl}}", tmpT)));
            tmpR = $(tmpR);
            (function (button) {
              button.find(".topicIcon").on("error", function () {
                button.find(".topicIcon").attr("src", "./images/topic icons/generic.png");
              });
            })(tmpR);
            tmpR.disableDrag();
            tmpQ
              ? tmpR.clickExclOnce(function () {
                  UI.pickTopicClick(this);
                })
              : (tmpR.addClass("disabledButton"),
                tmpR.removeAttr("onClick"),
                tmpR.addClass("no-hover").addClass("no-click"));
            // Hint audience (chỉ topic không khoá, đã có knowledge + target audience).
            !tmpU &&
              GameManager.areHintsEnabled() &&
              GameManager.company.canSetTargetAudience() &&
              Knowledge.hasTopicAudienceWeightingKnowledge(GameManager.company, topic) &&
              (tmpR.find(".hints").html(Knowledge.getTopicAudienceHtml(GameManager.company, topic)),
              tmpR.addClass("hintsEnabled"));
            tmpR.css("position", "absolute");
            tmpR.css("top", 140 * row + 10 * row);
            tmpR.css("left", 190 * (col - 1) + 10);
            tmpR.css("font-size", UI.pickTopicFontSize + "pt");
            listContainer.append(tmpR);
          }
          UI.createDraggable(listContainer);
          modalData.find(".selectionOverlayContainer").fadeIn("fast");
        });
  };
  // Chốt topic lên nút: text nút topic có thể kèm hint xuống dòng — lấy dòng đầu.
  // tmpA (tham số): (1) text nút topic → (2) mảng dòng đã split.
  UI._selectTopic = function (tmpA) {
    tmpA && (tmpA = tmpA.trim());
    const button = $(".simplemodal-data").find(".pickTopicButton");
    tmpA = tmpA.split("\n");
    button.get(0).innerText = tmpA[0];
    button.removeClass("selectorButtonEmpty");
    UI.maxFont(undefined, button, 18);
    $(".simplemodal-data").find(".selectionOverlayContainer").fadeOut("fast");
    UI._updateGameDefinitionNextButtonEnabled();
  };
  // Mở overlay chọn platform cho slot tương ứng nút (platform2/3 → slot 1/2): slot 0
  // khoá khi lockedSettings; bấm slot vượt số platform đã chọn → pulsate nút trước đó.
  // tmpN: (1) nút "Remove Platform" → (2) card platform đang dựng.
  UI.pickPlatformClick = function (button) {
    Sound.click();
    const slotIndex = button.hasClass("platform2") ? 1 : button.hasClass("platform3") ? 2 : 0,
      game = GameManager.company.currentGame;
    if (0 === slotIndex && game && game.flags.lockedSettings && game.flags.lockedSettings.platform)
      $(".simplemodal-data")
        .find("#pickPlatformButton")
        .parent(".centeredButtonWrapper")
        .effect("shake", { times: 2, distance: 5 }, 50);
    else if (game && game.platforms.length < slotIndex) {
      let selector = ".pickPlatformButton";
      0 < game.platforms.length && (selector += ".platform" + game.platforms.length);
      $($(".simplemodal-data").find(selector).get(0)).effect("pulsate", { times: 2 });
    } else
      PlatformShim.execUnsafeLocalFunction(function () {
        let platformList, game, tmpN;

        const modalData = $(".simplemodal-data");
        modalData.find(".overlayTitle").text("Pick Platform".localize("heading"));
        const listContainer = modalData.find(".listContainer");
        listContainer.empty();
        // Danh sách: platform trên thị trường trừ các platform game đã chọn (cộng lại
        // platform đang ở slot này), sắp theo tổng thị phần giảm dần.
        ((platformList = Platforms.getPlatformsOnMarket(GameManager.company)),
          (game = GameManager.company.currentGame),
          (platformList = platformList.except(game.platforms)));
        game.platforms.length > slotIndex && platformList.push(game.platforms[slotIndex]);
        platformList = platformList.slice().sort((p1, p2) => {
          return (
            Platforms.getTotalMarketSizePercent(p2, GameManager.company) -
            Platforms.getTotalMarketSizePercent(p1, GameManager.company)
          );
        });
        if (1 < game.platforms.length && game.platforms.length > slotIndex) {
          tmpN = $("<div class='removePlatformButton whiteButton'></div>").text(
            "Remove Platform".localize()
          );
          (function (removeButton) {
            removeButton.clickExcl(function () {
              Sound.click();
              const platforms = GameManager.company.currentGame.platforms;
              platforms.length <= slotIndex || platforms.splice(slotIndex, 1);
              $(".simplemodal-data").find(".selectionOverlayContainer").fadeOut("fast");
              UI._updatePickPlatformButtonStates(game);
              UI._updateGameDefinitionNextButtonEnabled();
              UI._updateGameDefinitionCost();
            });
          })(tmpN);
          listContainer.append(tmpN);
        }
        // Card platform: ảnh, chi phí dev, giá license (đỏ nếu thiếu tiền), thị phần,
        // hint audience/genre; đã có license → chọn thẳng, đủ tiền → hỏi mua, còn lại khoá.
        for (let i = 0; i < platformList.length; i++) {
          tmpN = $("#platformButtonTemplate").clone();
          tmpN.removeAttr("id");
          let platform = platformList[i];
          tmpN.platformId = platform.id;
          let licensed = -1 != GameManager.company.licencedPlatforms.indexOf(platform);
          tmpN
            .find(".platformButtonImage")
            .attr("src", Platforms.getPlatformImage(platform, GameManager.company.currentWeek));
          tmpN.find(".platformTitle").text(platform.name);
          tmpN
            .find(".cost")
            .text("Dev. cost: ".localize() + UI.getShortNumberString(platform.developmentCosts));
          licensed
            ? tmpN.find(".licenseCost").hide()
            : (tmpN
                .find(".licenseCost")
                .text("License cost: ".localize() + UI.getShortNumberString(platform.licencePrize)),
              GameManager.company.cash < platform.licencePrize &&
                tmpN.find(".licenseCost").addClass("red"));
          tmpN
            .find(".marketShare")
            .text(
              "Marketshare: ".localize() +
                UI.getPercentNumberString(
                  Platforms.getTotalMarketSizePercent(platform, GameManager.company)
                )
            );
          if (GameManager.areHintsEnabled()) {
            let hintHtml = Knowledge.getPlatformAudienceHintHtml(GameManager.company, platform);
            hintHtml && tmpN.find(".audienceHints").html(hintHtml);
            (hintHtml = Knowledge.getPlatformGenreHintHtml(GameManager.company, platform)) &&
              tmpN.find(".genreHints").html(hintHtml);
          }
          (function (card) {
            licensed
              ? (card.addClass("whiteButton"),
                card.clickExclOnce(function () {
                  Sound.click();
                  UI._selectPlatform(card.platformId, button);
                }))
              : platform.licencePrize <= GameManager.company.cash
                ? (card.addClass("whiteButton"),
                  card.clickExclOnce(function () {
                    Sound.click();
                    UI.buyPlatform(
                      $(this).find(".platformTitle").get(0).innerText,
                      function (purchased) {
                        purchased && UI._selectPlatform(card.platformId, button);
                      }
                    );
                  }))
                : card.addClass("disabledButton");
          })(tmpN);
          listContainer.append(tmpN);
        }
        UI.createDraggable(listContainer);
        modalData.find(".selectionOverlayContainer").fadeIn("fast");
      });
  };
  // Ghi platform vào slot của game: đúng cuối mảng thì push, đã có thì thay;
  // slot nhảy cóc → throw chuỗi (không bao giờ xảy ra qua UI vì đã pulsate chặn).
  const setGamePlatform = function (slotIndex, platform) {
    const platforms = GameManager.company.currentGame.platforms;
    if (platforms.length == slotIndex) platforms.push(platform);
    else if (platforms.length >= slotIndex) platforms[slotIndex] = platform;
    else throw "unexpected platform length";
    UI._updatePickPlatformButtonStates(GameManager.company.currentGame);
  };
  // Đo bề rộng/cao chuỗi ở cỡ chữ cho trước (bold, ×1.1 dự phòng).
  // tmpA (tham số): (1) chuỗi cần đo → (2) Text đo.
  UI.getMeasuredWidth = function (tmpA, fontSize) {
    const font = "bold {0}pt {1}".format(fontSize, UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans");
    tmpA = new createjs.Text(tmpA, font, "black");
    return 1.1 * tmpA.getMeasuredWidth();
  };
  // tmpC (tham số): (1) cỡ chữ → (2) chuỗi font.
  UI.getMeasuredHeight = function (tmpA, tmpC, lineWidth) {
    tmpC = "bold {0}pt {1}".format(tmpC, UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans");
    tmpA = new createjs.Text(tmpA, tmpC, "black");
    lineWidth && (tmpA.lineWidth = lineWidth);
    return 1.1 * tmpA.getMeasuredHeight();
  };
  // Đồng bộ 3 nút chọn platform theo số platform đã chọn (slot kế tiếp mở, xa hơn mờ).
  // tmpD: (1) chuỗi selector nút slot → (2) phần tử nút.
  UI._updatePickPlatformButtonStates = function (game) {
    let tmpD, label;

    for (let modalData = $(".simplemodal-data"), i = 0; 3 > i; i++) {
      tmpD = ".pickPlatformButton";
      0 < i && (tmpD += ".platform" + (i + 1));
      ((tmpD = $(modalData.find(tmpD).get(0))), (label = "Pick Platform".localize()));
      // QUIRK: gọi xong vứt kết quả — giữ.
      GameManager.company.canDevelopMultiPlatform();
      game.platforms.length >= i
        ? (tmpD
            .removeClass("selectorButtonEmpty")
            .removeClass("selectorButtonInactive windowStepActionButtonDisabled")
            .addClass("selectorButton windowStepActionButton"),
          game.platforms[i] && (label = game.platforms[i].name),
          tmpD.text(label))
        : tmpD
            .addClass("selectorButtonInactive windowStepActionButtonDisabled")
            .removeClass("selectorButton windowStepActionButton")
            .text("Pick Platform".localize());
      UI.maxFont(undefined, tmpD, 18, label);
    }
  };
  // Chốt platform lên nút (buttonEl thiếu → nút slot đầu) và ghi vào game nếu đang
  // ở màn game definition.
  UI._selectPlatform = function (platformId, buttonEl) {
    const platform = GameManager.company.licencedPlatforms.first(function (candidate) {
        return candidate.id === platformId;
      }),
      button = buttonEl ? $(buttonEl) : $(".simplemodal-data").find("#pickPlatformButton");
    button.get(0).innerText = platform.name;
    $(".simplemodal-data").find("#gameDefinition") &&
      setGamePlatform(
        button.hasClass("platform2") ? 1 : button.hasClass("platform3") ? 2 : 0,
        platform
      );
    button.removeClass("selectorButtonEmpty");
    $(".simplemodal-data").find(".selectionOverlayContainer").fadeOut("fast");
    UI._updateGameDefinitionNextButtonEnabled();
    UI._updateGameDefinitionCost();
  };
  // Hộp xác nhận mua license (tra platform theo TÊN); đồng ý → trừ tiền qua
  // GameManager.buyPlatform rồi gọi onDone(!0).
  UI.buyPlatform = function (platformName, onDone) {
    const platform = GameManager.company.availablePlatforms
      .concat(GameManager.company.licencedPlatforms)
      .first(function (candidate) {
        return candidate.name == platformName;
      });
    if (platform) {
      const message =
        "You require a developer license to be able to develop for this platform.<br/><br/> Do you want to pay <strong>{0}</strong> to acquire a license for the <strong>{1}</strong>?"
          .localize()
          .format(UI.getLongNumberString(platform.licencePrize), platform.name);
      $("#purchasePlatformDialog")
        .find(".purchasePlatformMessage")
        .html(PlatformShim.toStaticHtml(message));
      $("#purchasePlatformDialog").dialog({
        draggable: false,
        modal: true,
        resizable: false,
        show: "fade",
        zIndex: 6e3,
        open: function () {
          $(this).siblings(".ui-dialog-titlebar").remove();
          $(this)
            .find(".cancelActionButton")
            .clickExclOnce(function () {
              Sound.click();
              $("#purchasePlatformDialog").dialog("close");
            });
          $(this)
            .find(".confirmActionButton")
            .clickExclOnce(function () {
              Sound.click();
              $("#purchasePlatformDialog").dialog("close");
              GameManager.buyPlatform(platform);
              onDone(true);
            });
          UI.maxFont("bolder", $(this).find(".windowTitle"), 34);
        },
      });
    }
  };
  // Mở overlay chọn genre chính / chốt genre vừa bấm; genre trùng nút Second Genre
  // bị khoá. tmpQ: (1) genre đang xét → (2) chuỗi HTML → (3) phần tử jQuery.
  // tmpP: (1) url icon → (2) cờ "khác genre phụ → bấm được".
  UI.pickGenreClick = function (clicked) {
    Sound.click();
    const game = GameManager.company.currentGame;
    game && game.flags.lockedSettings && game.flags.lockedSettings.genre
      ? $(".simplemodal-data")
          .find("#pickGenreButton")
          .parent(".centeredButtonWrapper")
          .effect("shake", { times: 2, distance: 5 }, 50)
      : clicked
        ? UI._selectGenre($(clicked).find(".topicButtonText").text())
        : PlatformShim.execUnsafeLocalFunction(function () {
            let tmpQ, tmpP;

            const modalData = $(".simplemodal-data");
            modalData.find(".overlayTitle").text("Pick Genre".localize("heading"));
            const listContainer = modalData.find(".listContainer");
            listContainer.empty();
            for (
              let genres = General.getAvailableGenres(GameManager.company),
                secondGenreName = modalData.find("#pickSecondGenreButton").get(0).innerText,
                col = 0,
                row = 0,
                i = 0;
              i < genres.length;
              i++
            ) {
              col++;
              2 < col && (row++, (col = 1));
              ((tmpQ = genres[i]),
                (tmpP = tmpQ.iconUrl
                  ? tmpQ.iconUrl
                  : "./images/genre icons/icon_genre_{0}.png".format(tmpQ.id.toLowerCase())),
                (tmpQ =
                  '<div class="selectorButton pickTopicListButton"><img class="topicIcon" src="{{iconUrl}}"></img><span class="topicButtonText">{{name}}</span></div>'
                    .replace("{{name}}", tmpQ.name)
                    .replace("{{iconUrl}}", tmpP)),
                (tmpQ = $(tmpQ)));
              (function (button) {
                button.find(".topicIcon").on("error", function () {
                  button.find(".topicIcon").attr("src", "./images/genre icons/generic.png");
                });
              })(tmpQ);
              tmpQ.css("position", "absolute");
              tmpQ.css("top", 140 * row + 10 * row);
              tmpQ.css("left", 190 * (col - 1) + 110);
              tmpQ.addClass("whiteButton");
              tmpP = secondGenreName != genres[i].name;
              tmpQ.disableDrag();
              tmpP
                ? tmpQ.clickExclOnce(function () {
                    UI.pickGenreClick(this);
                  })
                : (tmpQ.addClass("disabledButton"),
                  tmpQ.removeAttr("onClick"),
                  tmpQ.addClass("no-hover").addClass("no-click"));
              listContainer.append(tmpQ);
              // QUIRK: createDraggable nằm TRONG vòng for — giữ.
              UI.createDraggable(listContainer);
            }
            modalData.find(".selectionOverlayContainer").fadeIn("fast");
          });
  };
  // Chốt genre vào nút theo slot (2 = genre phụ); bấm lại tên đang chọn chỉ reset
  // NHÃN (xem header). Chọn genre chính xong thì mở khoá nút Second Genre.
  // tmpF: (1) nút genre theo slot → (2) object GameGenre tra theo tên.
  // tmpD: (1) text hiện tại của nút → (2) currentGame.
  UI._selectGenre = function (name, slot) {
    let tmpF =
        2 == slot
          ? $(".simplemodal-data").find("#pickSecondGenreButton")
          : $(".simplemodal-data").find("#pickGenreButton"),
      tmpD = tmpF.get(0).innerText;
    tmpD && (tmpD = tmpD.trim());
    name == tmpD
      ? (tmpF.text("Pick Genre".localize()), tmpF.addClass("selectorButtonEmpty"))
      : (tmpF.text(name), tmpF.removeClass("selectorButtonEmpty"));
    tmpF = GameGenre.getAll().first(function (candidate) {
      return candidate.name == name;
    });
    tmpD = GameManager.company.currentGame;
    2 != slot
      ? ((tmpD.genre = tmpF),
        tmpD.genre &&
          $(".simplemodal-data")
            .find("#pickSecondGenreButton")
            .removeClass("selectorButtonInactive windowStepActionInactive")
            .addClass("selectorButton windowStepActionButton"))
      : (tmpD.secondGenre = tmpF);
    $(".simplemodal-data").find(".selectionOverlayContainer").fadeOut("fast");
    UI._updateGameDefinitionNextButtonEnabled();
  };
  // Overlay genre phụ: chặn khi chưa chọn genre chính (pulsate nút chính); genre
  // trùng nút genre chính bị khoá. tmpQ: (1) genre → (2) chuỗi HTML → (3) jQuery.
  UI.pickSecondGenreClick = function (clicked) {
    Sound.click();
    const game = GameManager.company.currentGame;
    game && game.flags.lockedSettings && game.flags.lockedSettings.secondGenre
      ? $(".simplemodal-data")
          .find("#pickSecondGenreButton")
          .parent(".centeredButtonWrapper")
          .effect("shake", { times: 2, distance: 5 }, 50)
      : game && !game.genre
        ? $(".simplemodal-data").find("#pickGenreButton").effect("pulsate", { times: 2 })
        : clicked
          ? UI._selectGenre($(clicked).find(".topicButtonText").text(), 2)
          : PlatformShim.execUnsafeLocalFunction(function () {
              let tmpQ, iconUrl;

              const modalData = $(".simplemodal-data");
              modalData.find(".overlayTitle").text("Pick Genre".localize("heading"));
              const listContainer = modalData.find(".listContainer");
              listContainer.empty();
              for (
                let genres = General.getAvailableGenres(GameManager.company),
                  firstGenreName = modalData.find("#pickGenreButton").get(0).innerText,
                  col = 0,
                  row = 0,
                  i = 0;
                i < genres.length;
                i++
              ) {
                col++;
                2 < col && (row++, (col = 1));
                ((tmpQ = genres[i]),
                  (iconUrl = tmpQ.iconUrl
                    ? tmpQ.iconUrl
                    : "./images/genre icons/icon_genre_{0}.png".format(tmpQ.id.toLowerCase())),
                  (tmpQ =
                    '<div class="selectorButton pickTopicListButton"><img class="topicIcon" src="{{iconUrl}}"></img><span class="topicButtonText">{{name}}</span></div>'
                      .replace("{{name}}", tmpQ.name)
                      .replace("{{iconUrl}}", iconUrl)),
                  (tmpQ = $(tmpQ)));
                (function (button) {
                  button.find(".topicIcon").on("error", function () {
                    button.find(".topicIcon").attr("src", "./images/genre icons/generic.png");
                  });
                })(tmpQ);
                tmpQ.css("position", "absolute");
                tmpQ.css("top", 140 * row + 10 * row);
                tmpQ.css("left", 190 * (col - 1) + 110);
                tmpQ.addClass("whiteButton");
                tmpQ.disableDrag();
                firstGenreName == genres[i].name
                  ? (tmpQ.addClass("disabledButton"),
                    tmpQ.removeAttr("onClick"),
                    tmpQ.addClass("no-hover").addClass("no-click"))
                  : tmpQ.clickExclOnce(function () {
                      UI.pickSecondGenreClick(this);
                    });
                listContainer.append(tmpQ);
              }
              UI.createDraggable(listContainer);
              modalData.find(".selectionOverlayContainer").fadeIn("fast");
            });
  };
  // Chốt engine vừa bấm (clicked là nút có .engineId) / mở overlay danh sách engine
  // đảo ngược (mới nhất trước). tmpP: (1) engine đang xét → (2) wrapper nút.
  UI.pickEngineClick = function (clicked) {
    Sound.click();
    if (clicked) {
      const engine = GameManager.company.engines.first(function (candidate) {
          return candidate.id === clicked.engineId;
        }),
        engineName = engine.name,
        button = $(".simplemodal-data").find(".pickEngineButton");
      button.get(0).innerText = engineName;
      $(".simplemodal-data").find("#gameDefinition") &&
        (GameManager.company.currentGame.engine = engine);
      button.removeClass("selectorButtonEmpty");
      $(".simplemodal-data").find(".selectionOverlayContainer").fadeOut("fast");
      UI._updateGameDefinitionNextButtonEnabled();
    } else
      PlatformShim.execUnsafeLocalFunction(function () {
        const modalData = $(".simplemodal-data");
        modalData.find(".overlayTitle").text("Pick Engine".localize("heading"));
        const listContainer = modalData.find(".listContainer");
        listContainer.empty();
        const engineContainer = $('<div class="engineButtonContainer"></div>');
        listContainer.append(engineContainer);
        for (
          let templateHtml = $("#engineButtonTemplate").get(0).outerHTML,
            engines = GameManager.company.engines.slice().reverse(),
            i = 0;
          i < engines.length;
          i++
        ) {
          let tmpP = engines[i],
            engineButton = $(templateHtml);
          engineButton.engineId = tmpP.id;
          engineButton.text(tmpP.name);
          engineButton.addClass("whiteButton");
          (function (button) {
            button.clickExcl(function () {
              UI.pickEngineClick(button);
            });
          })(engineButton);
          tmpP = $('<div class="centeredButtonWrapper"></div>');
          tmpP.append(engineButton);
          engineContainer.append(tmpP);
        }
        UI.createDraggable(listContainer);
        modalData.find(".selectionOverlayContainer").fadeIn("fast");
      });
  };
})();
