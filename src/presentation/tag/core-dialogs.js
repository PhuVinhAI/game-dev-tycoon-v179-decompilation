import { tagMod } from "./state.js";

/* Áp dụng các thành phần TAG cho những hộp thoại mới của core. */
export function installCoreDialogs() {
  const releaseDialog = $("#releasePlanningDialog");
  releaseDialog.find(".releasePlanningSection").addClass("tm-modal-section");
  releaseDialog
    .find(".releaseModeButton, .cancelReleasePlanningButton")
    .removeClass("whiteButton")
    .addClass("btn-tm-action btn-tm-action-light");
  releaseDialog
    .find(".confirmReleasePlanningButton")
    .removeClass("orangeButton")
    .addClass("btn-tm-action btn-tm-action-success");

  const workstationDialogs = $(
    "#buyWorkstationDialog, #workstationDialog, #workstationQuickUpgradeDialog"
  );
  workstationDialogs
    .find(".workstationConfirmButton, .workstationUpgradeButton, .confirmActionButton")
    .removeClass("orangeButton")
    .addClass("btn-tm-action btn-tm-action-success");
  workstationDialogs
    .find(".cancelActionButton")
    .removeClass("whiteButton btn-tm-action-danger")
    .addClass("btn-tm-action btn-tm-action-light");

  tagMod.patch(UI, "showWorkstationWindow", function () {
    $(
      "#workstationDialog .workstationQuickUpgradeButton, #workstationDialog .workstationChangeChassisButton"
    )
      .removeClass("orangeButton")
      .addClass("btn-tm-action btn-tm-action-light");
  });

  $(".notificationSkipButton, .skipButton")
    .removeClass("whiteButton")
    .addClass("btn-tm-action btn-tm-action-light tag-glyph-action tag-glyph-skip");
}
