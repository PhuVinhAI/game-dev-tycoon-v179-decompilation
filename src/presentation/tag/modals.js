import { MOD_DIR, tagMod } from "./state.js";

export function installModals() {
  UI.closeButtonTemplate =
    '<div class="closeDialogButton fontCharacterButton icon-remove btn-tm-icon btn-tm-icon-only btn-tm-icon-only-lg btn-velvet-red exitButton">' +
    '<div class="iconContainer"><img src="' +
    MOD_DIR +
    'Img/MainMenuIcons/x.png"></div></div>';

  $(".closeDialogButton").addClass("btn-tm-icon btn-tm-icon-only exitButton");

  tagMod.patch(UI, "_showNotification", function (notification) {
    if (notification && notification.options && notification.options.length >= 3) {
      $(".notificationThreeOptions .notificationOption3").show();
    }
  });
}
