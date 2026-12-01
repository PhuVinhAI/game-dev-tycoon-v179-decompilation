/**
 * CustomAlert — thay window.alert bằng hộp thông báo trong game (xếp chồng
 * lệch 5px mỗi hộp). Loại: ERR/SUCC/HINT/WARN/INFO/RESP/TUT — đổi màu + icon.
 * Với lỗi (ERR): đính kèm danh sách mod đang bật, version, HĐH, kênh phân phối
 * để người chơi tự kiểm tra lỗi local. Không mở URL ngoài.
 */

import { PlatformShim } from "../../../core/platform-shim.js";
import { publishRuntime } from "../../../runtime/compatibility.js";

let CustomAlert = {};
(function (customAlert) {
  // Ghi đè window.alert toàn cục → log console + hiện hộp CustomAlert
  customAlert.init = function () {
    window.alert = function (message, type) {
      console.log("-- Alert Log --");
      console.log("Type: " + type);
      console.log("Message: " + message);
      console.log("-- --------- --");
      customAlert.show(message, type);
    };
  };
  customAlert.stack = [];
  customAlert.info = function (message) {
    customAlert.show(message, "INFO");
  };
  customAlert.warn = function (message) {
    customAlert.show(message, "WARN");
  };
  customAlert.error = function (message) {
    customAlert.show(message, "ERR");
  };
  customAlert.response = function (message) {
    customAlert.show(message, "RESP");
  };
  customAlert.success = function (message) {
    customAlert.show(message, "SUCC");
  };
  customAlert.tutorial = function (message) {
    customAlert.show(message, "TUT");
  };
  customAlert.hint = function (message) {
    customAlert.show(message, "HINT");
  };
  customAlert.show = function (message, type, urlTitle, url) {
    message = ("" + message).replaceAll("\n", "<br/>");
    type = type ? type.toUpperCase() : "ERROR";
    const windowElement = $(window),
      windowWidth = windowElement.width();
    windowElement.height();
    let left = 0.5 * windowWidth - 360,
      box = $(document.createElement("div")),
      closeButton = $(document.createElement("div")),
      iconClass = "",
      targetUrl = url;
    box.addClass("errorMessage window");
    box.addClass("ul-vt-textbox");
    box.css({ left: left, top: 20 });
    closeButton.addClass("icon-remove-sign");
    closeButton.addClass("errorMessage button close");
    closeButton.attr("title", "Close this update notification");
    let headerText;
    switch (type) {
      case "ERR":
        headerText = "Error Alert";
        box.addClass("msg-error");
        iconClass = "icon-warning-sign";
        break;
      case "SUCC":
        headerText = "Success Alert";
        box.addClass("msg-success");
        iconClass = "icon-ok-circle";
        break;
      case "HINT":
        headerText = "Hint Alert";
        box.addClass("msg-hint");
        iconClass = "icon-eye-open";
        break;
      case "WARN":
        headerText = "Warning Alert";
        box.addClass("msg-warning");
        iconClass = "icon-exclamation-sign";
        break;
      case "INFO":
        headerText = "Information Alert";
        box.addClass("msg-info");
        iconClass = "icon-info-sign";
        break;
      case "RESP":
        headerText = "Information Alert";
        box.addClass("msg-response");
        iconClass = "icon-envelope";
        break;
      case "TUT":
        headerText = "Tutorial Alert";
        box.addClass("msg-tutorial");
        iconClass = "icon-comment";
        break;
      default:
        ((headerText = "Error Alert"),
          box.addClass("msg-default"),
          (iconClass = "icon-exclamation-sign"));
    }
    $("body").append(box);
    box.html(
      '<h3><i class="' +
        iconClass +
        ' icon-2x">&nbsp;&nbsp;<span class="errorMessage-header">' +
        headerText +
        '</span></i></h3><p class="errorMessage">' +
        message +
        "</p>"
    );
    // Lỗi: đính thêm thông tin chẩn đoán (mod, version, HĐH, kênh phân phối)
    if ("ERROR" === type || "ERR" === type)
      try {
        let modListHtml = "";
        let distribution = "";
        distribution = "Standalone";
        let platformName = "";
        const runtimePlatform =
          PlatformShim.hasNode && PlatformShim.hasNode() && "undefined" != typeof process
            ? process.platform
            : navigator.platform || "";
        switch (runtimePlatform) {
          case "darwin":
            platformName += "Mac";
            break;
          case "freebsd":
            platformName += "FreeBSD";
            break;
          case "linux":
            platformName += "Linux";
            break;
          case "sunos":
            platformName += "Sunos";
            break;
          case "win32":
            platformName += "Windows";
            PlatformShim.ISWIN8 && (platformName += " 8");
            break;
          default:
            platformName += "unknown";
        }
        PlatformShim.ISWIN8 ||
          ($.grep(ModSupport.currentMods, function (modId, index) {
            ModSupport.availableMods.forEach((mod) => {
              modId == mod.id && (modListHtml += "<li>" + mod.name + " by " + mod.author + "</li>");
            });
          }),
          1 > modListHtml.length && (modListHtml = "<li>No mods activated.</li>"),
          (modListHtml = "<ul style='text-align:left;'>{0}</ul>".format(modListHtml)),
          box.append(
            "{0}Enabled Mods: {1}{2}".format(
              "<p class='errorMessage left'><span>",
              "</span> </p>",
              modListHtml
            )
          ));
        box.append(
          "{0}Game Version: {1}{2}{3}".format(
            "<p class='errorMessage left'><span>",
            "</span> ",
            PlatformShim.getVersion(),
            "</p>"
          )
        );
        box.append(
          "{0}Platform: {1}{2}{3}".format(
            "<p class='errorMessage left'><span>",
            "</span> ",
            platformName,
            "</p>"
          )
        );
        box.append(
          "{0}Distribution: {1}{2}{3}".format(
            "<p class='errorMessage left'><span>",
            "</span> ",
            distribution,
            "</p>"
          )
        );
      } catch (e) {
        box.append(
          "{0}Note: {1}{2}{3}".format(
            "<p class='errorMessage left'><span>",
            "</span> ",
            "Error occurred before the game finished intialising.",
            "</p>"
          )
        );
      }
    closeButton.prependTo(box);
    closeButton.clickExcl(function () {
      const stackIndex = customAlert.stack.indexOf(box);
      -1 < stackIndex && customAlert.stack.splice(stackIndex, 1);
      box.remove();
    });
    customAlert.stack.push(box);
    // Hộp sau lệch dần 5px theo số hộp đang mở
    customAlert.stack &&
      0 < customAlert.stack.length &&
      box.css({
        left: "+=" + -(5 * customAlert.stack.length),
        top: "+=" + 5 * customAlert.stack.length,
      });
  };
  return customAlert;
})(CustomAlert || {});

publishRuntime({
  get CustomAlert() {
    return CustomAlert;
  },
  set CustomAlert(value) {
    CustomAlert = value;
  },
});

export { CustomAlert };
