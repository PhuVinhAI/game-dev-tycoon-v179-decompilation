/* ============================================================
 * UI/FEEDBACK — NOTIFICATIONS DIALOG (dispatcher + dialog thông báo chung)
 * ------------------------------------------------------------
 * UI._showNotification là TRẠM TRUNG CHUYỂN mọi notification trong game:
 * switch theo header dạng sentinel "{Reviews}" / "{GameDefinition}"... để
 * mở dialog chuyên dụng tương ứng; header thường (không khớp case nào) rơi
 * vào dialog thông báo chung showGenericNotification — hiệu ứng máy đánh
 * chữ (jquery-typewrite) + 1-3 nút lựa chọn. Kèm dialog tin "ra mắt
 * platform mới" (showPlatformReleaseNews, header "{PlatformReleaseNews}").
 *
 * Điểm hành vi đáng chú ý (giữ nguyên 1:1):
 *   - Dialog chung có SIDE EFFECT chỉnh cỡ chữ các <span> trên #sidebar
 *     mỗi lần hiện notification có options.
 *   - buttonText === "{noButton}" là sentinel ẩn nút.
 *   - Sau khi đóng: còn notification active thì mở tiếp cái kế (chuỗi
 *     modal nối nhau), hết thì mới gọi callback onDone.
 * ============================================================ */

import { UI } from "../init.js";
import { GameManager } from "../../../core/game-manager.js";
import { Sound } from "../../../core/sound.js";
import { General } from "../../../domain/simulation/general.js";
import { Platforms } from "../../../domain/content/platforms.js";

(function () {
  let fitTitleText, measureButtonWidth, showGenericNotification;

  /* Mở notification đầu hàng đợi (gọi khi resume / sau sự kiện).
   * onDone: gọi ngay nếu hàng đợi rỗng, hoặc chuyển tiếp cho dialog.
   * tmpB: (1) danh sách activeNotifications → (2) notification đầu hàng. */
  UI.showNotifications = function (onDone) {
    let tmpB = GameManager.company.activeNotifications;
    0 === tmpB.length && onDone && onDone();
    tmpB = tmpB[0];
    UI._supressModalAnimations = false;
    UI._showNotification(tmpB, onDone);
  };
  /* Dispatcher: pause game, bắn event beforeShowingNotification rồi route
   * theo notification.header sang dialog chuyên dụng. */
  UI._showNotification = function (notification, onDone) {
    GameManager.pause(true);
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.ui.beforeShowingNotification, {
      notification: notification,
    });
    switch (notification.header) {
      case "{Reviews}":
        // Đánh dấu game mới nhất đã xem review TRƯỚC khi mở cửa sổ review.
        GameManager.company.gameLog.last().reviewMessageDisplayed = true;
        UI.showReviewWindow(notification, onDone);
        break;
      case "{BoothPicker}":
        GameManager.showBoothList(notification, onDone);
        break;
      case "{GameDefinition}":
        UI._showGameDefinition(notification, onDone);
        break;
      case "{FeatureList}":
        UI._showFeatureList(notification, onDone);
        break;
      case "{MarketingList}":
        UI.showMarketingList(notification, onDone);
        break;
      case "{ReleaseGame}":
        UI._showReleaseGame(notification, onDone);
        break;
      case "{ReleasePlanning}":
        UI._showReleasePlanning(notification, onDone);
        break;
      case "{GameConferenceAnimation}":
        UI._showGameConferenceAnimation(notification, onDone);
        break;
      case "{Research}":
        UI.showResearchMenu(notification, onDone);
        break;
      case "{Training}":
        UI.showTrainingMenu(notification, onDone);
        break;
      case "{CreateEngine}":
        UI.showCreateEngineMenu(notification, onDone);
        break;
      case "{FindContractWork}":
        UI.showFindContractWorkMenu(notification, onDone);
        break;
      case "{DevelopConsole}":
        UI.showDevelopConsoleMenu(notification, onDone);
        break;
      case "{GameEnd}":
        UI.showGameEnd(notification, onDone);
        break;
      case "{PlatformReleaseNews}":
        UI.showPlatformReleaseNews(notification, onDone);
        break;
      case "{enterCompanyName}":
        UI.showNewGameView(notification, onDone);
        break;
      case "{HireStaff}":
        UI.showHireStaff(notification, onDone);
        break;
      case "{PostMortemComplete}":
        UI.showPostMortemComplete(notification, onDone);
        break;
      default:
        showGenericNotification(notification, onDone);
    }
  };
  /* fitTitleText(titleEl, text, tmpC): co chữ tiêu đề từ 34pt xuống (tối
   * thiểu 10pt) đến khi vừa 390px (đo createjs ×1.1 dự phòng).
   *   tmpC: (1) cờ bỏ in đậm → (2) chuỗi font-weight. QUIRK: nơi gọi duy
   *   nhất trong file chỉ truyền 2 đối số → luôn rơi về "bolder".
   *   tmpG: (1) chuỗi font thử → (2) createjs.Text để đo (var kép trong do).
   * measureButtonWidth(tmpA): đo bề rộng text nút ở bold 22pt (×1.1).
   *   tmpA: (1) chuỗi text → (2) createjs.Text để đo. */
  ((fitTitleText = function (titleEl, text, tmpC) {
    let tmpG;

    let size = 34;
    tmpC = tmpC ? "" : "bolder";
    const fontFamily = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans";
    do {
      ((tmpG = "{0} {1}pt {2}".format(tmpC, size, fontFamily)),
        (tmpG = new createjs.Text(text, tmpG, "black")));
      size--;
    } while (390 < 1.1 * tmpG.getMeasuredWidth() && 10 < size);
    titleEl.css({ font: "{0} {1}pt {2}".format(tmpC, size, fontFamily) }).text(text);
  }),
    (measureButtonWidth = function (tmpA) {
      const font = "bold {0}pt {1}".format(22, UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans");
      tmpA = new createjs.Text(tmpA, font, "black");
      return 1.1 * tmpA.getMeasuredWidth();
    }),
    /* Dialog thông báo chung: tiêu đề co chữ + thân chữ gõ máy đánh chữ +
     * 1 nút mặc định hoặc 2-3 nút options (nút hiện dần sau khi gõ xong). */
    (showGenericNotification = function (notification, onDone) {
      let maxButtonWidth, tmpP;

      // tmpK: (1) container #notificationContent → (2) object option cho showModalContent.
      let tmpK = $("#notificationContent");
      tmpK.empty();
      const content = $("#notificationContentTemplate").clone();
      notification.options
        ? 2 == notification.options.length
          ? content.find(".smallWindow").removeClass("smallWindow").addClass("notificationTwoOptions")
          : content.find(".smallWindow").removeClass("smallWindow").addClass("notificationThreeOptions")
        : content.find(".notificationOption2").hide();
      // tmpL: (1) element tiêu đề → (2) chuỗi thân đã thay xuống dòng bằng <br />.
      let tmpL = content.find(".windowTitle");
      fitTitleText(tmpL, notification.header);
      (tmpL = notification.text) && (tmpL = tmpL.replace(/\n/g, "<br />"));
      notification.image
        ? (content.find(".notificationImage").attr("src", notification.image),
          content.find(".notificationImageContainer").show())
        : content.find(".notificationImageContainer").hide();
      // tmpP: (1) bề rộng text đo được → (2) cỡ chữ đã scale về tối đa 22pt
      // (lặp lại cặp nghĩa này cho từng nút option).
      const buttons = content
          .find(".notificationButton")
          .hide()
          .css({ opacity: 0 })
          .text(notification.buttonText),
        visibleButtons = [buttons[0]],
        skipButton = content.find(".notificationSkipButton").show();
      if (notification.options) {
        ((maxButtonWidth = 290),
          (tmpP = measureButtonWidth(notification.options[0])),
          (tmpP = Math.min((maxButtonWidth / tmpP) * 22, 22)));
        $(buttons[0]).css("font-size", tmpP + "pt");
        $(buttons[0]).text(notification.options[0]);
        tmpP = measureButtonWidth(notification.options[1]);
        tmpP = Math.min((maxButtonWidth / tmpP) * 22, 22);
        $(buttons[1]).css("font-size", tmpP + "pt");
        $(buttons[1]).text(notification.options[1]);
        visibleButtons.push(buttons[1]);
        2 < notification.options.length &&
          ((tmpP = measureButtonWidth(notification.options[2])),
          (tmpP = Math.min((maxButtonWidth / tmpP) * 22, 22)),
          $(buttons[2]).css("font-size", tmpP + "pt"),
          $(buttons[2]).text(notification.options[2]),
          visibleButtons.push(buttons[2]));
        // QUIRK side effect: scale luôn cỡ chữ các span trên sidebar theo bề
        // rộng hiện tại — chạy MỖI LẦN hiện notification có options.
        // tmpA: (1) bề rộng span → (2) cỡ chữ tỉ lệ.
        const sidebarWidth = $("#sidebar").width();
        $("#sidebar span").each(function () {
          let tmpA;
          ((tmpA = $(this).width()), (tmpA = (sidebarWidth / tmpA) * 12));
          $(this).css({ "font-size": tmpA, "line-height": tmpA / 1.2 + "px" });
        });
      } else
        ((maxButtonWidth = 290),
          (tmpP = measureButtonWidth(buttons[0].innerText)),
          (tmpP = Math.min((maxButtonWidth / tmpP) * 22, 22)),
          $(buttons[0]).css("font-size", tmpP + "pt"));
      // Click nút: gỡ notification, báo General.notificationShown kèm chỉ số
      // option (0/1, không khớp class nào thì mặc định 2), rồi nối chuỗi:
      // còn notification active → đóng và mở tiếp; hết → đóng + gọi onDone.
      let onButtonClick = function (event) {
          Sound.click();
          GameManager.removeFromActiveNotifications(notification);
          let optionIndex;
          notification.sourceId &&
            (optionIndex = $(event.srcElement).hasClass("notificationOption1")
              ? 0
              : $(event.srcElement).hasClass("notificationOption2")
                ? 1
                : 2);
          General.notificationShown(notification, optionIndex);
          GameManager.company &&
            (0 < GameManager.company.activeNotifications.length
              ? UI.closeModal(function () {
                  UI._showNotification(GameManager.company.activeNotifications[0], onDone);
                })
              : onDone
                ? UI.closeModal(function () {
                    onDone && onDone();
                  })
                : UI.closeModal());
        },
        buttonsShown = false,
        showButtons = function () {
          if (buttonsShown) return;
          buttonsShown = true;
          skipButton.hide();
          "{noButton}" === notification.buttonText ||
            $(visibleButtons)
              .show()
              .transition({ opacity: 1 }, "fast")
              .clickExclOnce(function (event) {
                onButtonClick(event);
              });
        },
        notificationText = content.find(".notificationText");
      skipButton.clickExclOnce(function () {
        Sound.click();
        notificationText.finishTypewrite();
      });
      notificationText.text(tmpL).typewrite({
        delay: 20,
        extra_char: "",
        replace_br: true,
        speedUpOnClick: true,
        soundLoop: "notificationTyping",
        volume: 0.12,
        callback: showButtons,
      });
      UI.IS_SEGOE_UI_INSTALLED || content.find(".notificationText").addClass("fallback");
      "{noButton}" === notification.buttonText && buttons.hide();
      tmpK.append(content);
      tmpK = {};
      notification.sound && $.extend(tmpK, { sound: notification.sound, volume: notification.volume });
      UI.showModalContent("#notificationContent", tmpK);
    }));
  /* Tin "platform mới ra mắt": notification.text chứa ID platform (không
   * phải text hiển thị) — tra trong Platforms.allPlatforms rồi dựng câu tin. */
  UI.showPlatformReleaseNews = function (notification, onDone) {
    let platform, tmpG;

    const container = $("#platformReleaseNewsContent");
    container.empty();
    const content = $("#platformReleaseNewsTemplate").clone();
    content.find(".windowTitle").text("News".localize("heading"));
    // tmpG: (1) chỉ số duyệt allPlatforms → (2) chuỗi câu tin đã format.
    for (tmpG = 0; tmpG < Platforms.allPlatforms.length; tmpG++)
      if (Platforms.allPlatforms[tmpG].id === notification.text) {
        platform = Platforms.allPlatforms[tmpG];
        break;
      }
    tmpG = "Today the new game platform {0} by {1} has been released."
      .localize()
      .format(platform.name, platform.company);
    content
      .find(".platformRelaseNewsImage")
      .attr("src", Platforms.getPlatformImage(platform, GameManager.company.currentWeek));
    let okButton = content
        .find(".platformReleaseOkButton")
        .hide()
        .css({ opacity: 0 })
        .text(notification.buttonText),
      skipButton = content.find(".platformReleaseSkipButton").show(),
      onOkClick = function () {
        Sound.click();
        GameManager.removeFromActiveNotifications(notification);
        0 < GameManager.company.activeNotifications.length
          ? UI.closeModal(function () {
              UI._showNotification(GameManager.company.activeNotifications[0], onDone);
            })
          : UI.closeModal(function () {
              onDone && onDone();
            });
      },
      okButtonShown = false,
      showOkButton = function () {
        if (okButtonShown) return;
        okButtonShown = true;
        skipButton.hide();
        okButton.show().transition({ opacity: 1 }, "fast").clickExclOnce(onOkClick);
      },
      newsText = content.find(".notificationText");
    skipButton.clickExclOnce(function () {
      Sound.click();
      newsText.finishTypewrite();
    });
    newsText
      .text(tmpG)
      .typewrite({
        delay: 20,
        extra_char: "",
        replace_br: true,
        speedUpOnClick: true,
        soundLoop: "notificationTyping",
        volume: 0.12,
        callback: showOkButton,
      });
    UI.IS_SEGOE_UI_INSTALLED || content.find(".notificationText").addClass("fallback");
    container.append(content);
    UI.showModalContent("#platformReleaseNewsContent", {
      disableCheckForNotifications: true,
      close: false,
    });
  };
})();
