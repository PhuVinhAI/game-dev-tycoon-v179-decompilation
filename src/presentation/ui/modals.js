/**
 * presentation/ui/modals.js — Hạ tầng dialog/modal của UI.
 * Không định nghĩa global mới — gắn thêm vào UI:
 *   - showModalContent / closeModal: modal chính của game (jquery.simplemodal),
 *     mở modal sẽ pause game (system pause), đóng modal resume lại;
 *   - isModalContentOpen / realignOpenDialogs / closeAllDialogs;
 *   - $.fn.gdDialog: wrapper jQuery UI dialog theo style game (tallWindow/smallWindow/wideWindow);
 *   - vá jQuery UI dialog cho IE (width "auto" tính sai).
 */
(function() {
  UI._modalContentOpenCount = 0;
  // Có dialog/modal nào đang mở không (gdDialog đang mở, simplemodal, hoặc các dialog cố định)
  UI.isModalContentOpen = function() { return openGdDialogs.some(function(dialogElement) { return !0 === dialogElement.dialog("isOpen") }) || 0 < UI._modalContentOpenCount || !0 === $("#newGameView").dialog("isOpen") || !0 === $("#loadView").dialog("isOpen") || !0 === $("#saveView").dialog("isOpen") || !0 === $("#overwriteGameDialog").dialog("isOpen") || !0 === $("#useKnowledgeFromPreviousGameDialog").dialog("isOpen") || !0 === $("#gameHistoryDialog").dialog("isOpen") || !0 === $("#platformReleaseNewsContent").dialog("isOpen") };
  // Căn giữa lại các dialog jQuery UI đang mở (gọi khi resize cửa sổ)
  UI.realignOpenDialogs = function() { var dialogs = $(document).find(".ui-dialog"),
      body = $(document.body);
    0 < dialogs.length && dialogs.position({ of: body, my: "center center", at: "center center", offset: "0 0" }) };
  UI._supressModalAnimations = !1;
  // Mở nội dung modal bằng simplemodal. options: close (cho phép đóng + nút X + ESC),
  // sound/volume, onOpen/onClose, disableCheckForNotifications.
  // Nếu còn notification đang chờ thì hiện notification trước rồi mới mở modal (đệ quy lại chính nó).
  UI.showModalContent = function(contentSelector, options) {
    options || (options = {});
    if (options.disableCheckForNotifications || "#notificationContent" == contentSelector) {
      GameManager.pause(!0);
      var allowClose = !0 === options.close;
      $(contentSelector).modal({
        close: allowClose,
        onOpen: function(modal) {
          options.sound ? Sound.playSoundOnce(options.sound, options.volume) : UI._supressModalAnimations || Sound.playSoundOnce("popupOpen", 0.35);
          if (allowClose) {
            var closeButton =
              $(UI.closeButtonTemplate);
            closeButton.css("z-index", 5E3);
            // Nút X: nếu đang mở overlay chọn (picker) thì chỉ đóng overlay, không đóng modal
            closeButton.clickExcl(function() { Sound.click(); var selectionOverlay = $(".simplemodal-data").find(".selectionOverlayContainer");
              0 < selectionOverlay.length && selectionOverlay.is(":visible") ? selectionOverlay.fadeOut("fast") : UI.closeModal() });
            $(".simplemodal-container").append(closeButton);
            TechTycoon.fire(modal, TechTycoon.eventKeys.ui.dialogOpen)
          }
          UI._modalContentOpenCount++;
          UI._supressModalAnimations || modal.container.addClass("windowStyleStartState");
          modal.overlay.show();
          modal.container.show();
          modal.data.show();
          modal.overlay.transit({ opacity: 0.2 }, UI._supressModalAnimations ? 0 :
            200);
          modal.container.removeClass("windowStyleStartState");
          modal.container.addClass("windowStyleShowState");
          $(".simplemodal-data").find(".windowTitle:first:visible"); // quirk gốc: kết quả bị vứt
          UI.maxFont("bolder", $(".simplemodal-data").find(".windowTitle:first:visible"), 34);
          if (options && options.onOpen) options.onOpen()
        },
        onClose: function(modal) {
          modal.container.removeClass("windowStyleShowState");
          UI._supressModalAnimations || (modal.container.addClass("windowStyleHideState"), modal.overlay.transit({ opacity: 0 }, 100));
          // Phần kết thúc đóng modal: chạy ngay nếu tắt animation, không thì đợi 100ms
          var finishClose = function() {
            UI.closeModal();
            modal.container.removeClass("windowStyleHideState");
            UI._modalContentOpenCount--;
            0 > UI._modalContentOpenCount && (UI._modalContentOpenCount = 0);
            if (options && options.onClose) options.onClose();
            UI.currentCloseCallback && (UI.currentCloseCallback(), UI.currentCloseCallback = null);
            0 === UI._modalContentOpenCount && GameManager.resume(!0)
          };
          UI._supressModalAnimations ? finishClose() : setTimeout(finishClose, 100);
          TechTycoon.fire(modal, TechTycoon.eventKeys.ui.dialogClose)
        },
        escClose: allowClose,
        zIndex: 4500
      })
    } else GameManager.showPendingNotifications(function() { PlatformShim.execUnsafeLocalFunction(function() { options.disableCheckForNotifications = !0;
        UI.showModalContent(contentSelector, options) }) })
  };
  UI.currentCloseCallback = null;
  // Đóng modal hiện tại; onClosed (nếu có) sẽ chạy sau khi modal đóng hẳn.
  UI.closeModal = function(onClosed) {
    // Còn notification chờ -> tắt animation để chuỗi popup nối nhau không giật
    UI._supressModalAnimations =
      0 < GameManager.company.activeNotifications.length;
    if (null != UI.currentCloseCallback && onClosed) throw "attempting to override existing callback"; // quirk gốc: throw chuỗi
    onClosed && (UI.currentCloseCallback = onClosed);
    PlatformShim.execUnsafeLocalFunction(function() { $.modal.close() })
  };
  // true trong lúc closeAllDialogs chạy — để gdDialog bỏ qua onClose của từng dialog
  var suppressOnClose = !1;
  // Đóng tất cả dialog/modal đang mở (dùng khi reset UI, load game…)
  UI.closeAllDialogs = function() {
    $("#newGameView").dialog("close");
    $("#loadView").dialog("close");
    $("#saveView").dialog("close");
    $("#overwriteGameDialog").dialog("close");
    $("#gameHistoryDialog").dialog("close");
    $("#platformReleaseNewsContent").dialog("close");
    $("#purchasePlatformDialog").dialog("close");
    $("#useKnowledgeFromPreviousGameDialog").dialog("close");
    $(document).find("#gamePausedOverlay").hide();
    UI.enableMainMenu();
    // Quirk gốc: handler close sẽ remove phần tử khỏi openGdDialogs ngay trong vòng lặp
    // (mảng bị mutate khi đang duyệt — có thể bỏ sót dialog)
    for (var i = 0; i < openGdDialogs.length; i++) suppressOnClose = !0, openGdDialogs[i].dialog("close");
    suppressOnClose = !1;
    $.modal.impl.o && ($.modal.impl.o.onClose = null);
    PlatformShim.execUnsafeLocalFunction(function() { $.modal.close() });
    UI._modalContentOpenCount = 0;
    UI.closeContextMenu()
  };
  // Vá jQuery UI dialog cho IE: dialog width "auto" bị tính sai -> ép width sau khi mở
  (function(jq) {
    var fixIEWidth = jq.noop;
    jq.browser.msie && (fixIEWidth = function(element) {
      element = jq(element).parent(".ui-dialog"); // tái sử dụng biến: nội dung -> khung dialog
      var width = element.innerWidth();
      width && element.css("width",
        width)
    });
    var originalInit = jq.ui.dialog.prototype._init;
    jq.ui.dialog.prototype._init = function() { if ("auto" == this.options.width) { var originalOpen = this.options.open;
        this.options.open = function() { fixIEWidth(this);
          originalOpen && originalOpen.apply(this) } } jq.browser.msie && "drop" == this.options.hide && (this.options.hide = "fold"); return originalInit.apply(this) }
  })(jQuery);
  // Danh sách gdDialog đã mở (isModalContentOpen/closeAllDialogs duyệt qua đây)
  var openGdDialogs = [];
  // Wrapper jQuery UI dialog theo style game. Kích thước theo class của phần tử:
  // tallWindow 600x650, smallWindow 500x350, wideWindow 800x650, mặc định auto.
  // options: close (cho phép đóng + nút X), zIndex (mặc định 5000), popout,
  // onOpen/onClose, disableOverlayFix.
  $.fn.gdDialog = function(options) {
    options || (options = {});
    void 0 == options.zIndex && (options.zIndex = 5E3);
    var width, height, styleClass;
    this.hasClass("tallWindow") ? (width = 600, height = 650, styleClass = "tallWindow") : this.hasClass("smallWindow") ? (width = 500, height = 350, styleClass = "smallWindow") : this.hasClass("wideWindow") &&
      (width = 800, height = 650, styleClass = "wideWindow");
    this.hasClass("windowBorder") && (styleClass += " windowBorder");
    var dialogElement = this;
    openGdDialogs.push(dialogElement);
    dialogElement.dialog({
      close: !1,
      closeOnEscape: options.close,
      draggable: !1,
      width: width ? width : "auto",
      height: height ? height : "auto",
      modal: !0,
      resizable: !1,
      show: "fade",
      zIndex: options.zIndex,
      open: function() {
        var contentElement = $(this);
        if (options.close) { var closeButton = $(UI.closeButtonTemplate);
          closeButton.css("z-index", options.zIndex + 500);
          closeButton.clickExclOnce(function() { Sound.click();
            dialogElement.dialog("close") });
          contentElement.parents(".ui-dialog:first").append(closeButton) } options.popout && $("#gameContainerWrapper").addClass("popout-active");
        contentElement.siblings(".ui-dialog-titlebar").remove();
        styleClass && $(contentElement).parents(".ui-dialog:first").addClass(styleClass);
        contentElement.parents(".ui-dialog:first").removeClass("ui-widget-content");
        if (options && options.onOpen) options.onOpen();
        options.disableOverlayFix || ($(".ui-widget-overlay:last").css("z-index", options.zIndex - 50), contentElement.parents(".ui-dialog:first").css("z-index", options.zIndex));
        TechTycoon.fire(contentElement, TechTycoon.eventKeys.ui.dialogOpen)
      },
      close: function() {
        options.popout && $("#gameContainerWrapper").removeClass("popout-active").addClass("popout-inactive");
        $(this).dialog("destroy");
        this.style.cssText =
          "display:none;"; - 1 != openGdDialogs.indexOf(dialogElement) && openGdDialogs.remove(dialogElement);
        if (options.onClose && !suppressOnClose) options.onClose();
        TechTycoon.fire($(this), TechTycoon.eventKeys.ui.dialogClose)
      }
    })
  }
})();
