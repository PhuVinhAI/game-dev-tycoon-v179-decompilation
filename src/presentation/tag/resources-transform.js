import { MOD_DIR } from "./state.js";

export function installResourceStyles() {
  restyleMainMenuButtons();
  restyleResourceButtons();
  restyleCharacterSetupButtons();
  restyleProjectDialogs();
}

function restyleMainMenuButtons() {
  $("#mainMenu .exitButton, #mainMenu .orangeButton")
    .removeClass("deleteButton orangeButton")
    .addClass("btn-tm-icon");
}

function restyleResourceButtons() {
  $("#resources .selectorButton.orangeButton").removeClass("orangeButton").addClass("btn-tm-action");
  $("#resources .selectorButton.deleteButton")
    .removeClass("deleteButton")
    .addClass("btn-tm-action btn-tm-action-danger");
  $("#resources .selectorButton.confirmActionButton").addClass("btn-tm-action btn-tm-action-success");
  $("#resources .selectorButton.cancelActionButton").addClass("btn-tm-action btn-tm-action-danger");
  $("#resources .notificationTwoOptions .notificationOption1").addClass("btn-tm-action-success");
  $("#resources .notificationTwoOptions .notificationOption2").addClass("btn-tm-action-danger");
}

function restyleCharacterSetupButtons() {
  $(".characterSexSelectionButton").addClass(
    "btn-tm-icon btn-tm-icon-only btn-highlight btn-red-purple"
  );
  $(".characterSexSelectionButton.femaleSex").removeClass("btn-red-purple").addClass("btn-girl-pink");
  $(".characterSexSelectionButton.maleSex").removeClass("btn-red-purple").addClass("btn-boy-blue");
  $(".characterPreviewContainer .baseButton").addClass(
    "btn-tm-icon btn-tm-icon-only btn-highlight btn-red-orange"
  );
  $(".characterSexSelectionButton .randomSexButton").remove();

  $(".characterSexSelectionButton").html(tagIcon("random_dice_white.svg"));
  $(".characterSexSelectionButton.femaleSex").html(tagIcon("female_icon_white.svg"));
  $(".characterSexSelectionButton.maleSex").html(tagIcon("male_icon_white.svg"));
  $(".characterPreviewArrowButton")
    .not(".saveSlotOptions")
    .html(tagIcon("right_pointing_arrowes_white.svg"));
}

function restyleProjectDialogs() {
  $("#selectFeatureMenuTemplate")
    .find(".featureDurationPreviewTitle")
    .html("Time Allocation".localize());
  $("#releaseGameDialog .trashGameButton").insertBefore("#releaseGameDialog .okButton");
  $("#releaseGameDialog .okButton").addClass("btn-tm-action-success");
  $("#startResearchButton, #createEngineButton").addClass("btn-tm-action");
}

function tagIcon(fileName) {
  return (
    '<div class="iconContainer"><img src="' + MOD_DIR + "Img/icon-svgs/white/" + fileName + '"></div>'
  );
}
