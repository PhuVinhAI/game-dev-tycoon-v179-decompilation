import { MOD_DIR, tagMod } from "./state.js";

export function installContextMenu() {
  const baseShowContextMenu = UI.showContextMenu.bind(UI);

  UI.showContextMenu = function (menuItems, event) {
    for (let itemIndex = 0; itemIndex < menuItems.length; itemIndex++) {
      if (
        menuItems[itemIndex].icon == "./images/context menu icons/icon_game_report.svg" ||
        menuItems[itemIndex].icon == "./images/context menu icons/icon_staff.svg"
      ) {
        menuItems.splice(itemIndex, 1);
        itemIndex--;
      }
    }

    baseShowContextMenu(menuItems, event);

    const character = UI.getCharUnderCursor();
    let isStaffMenu = false;
    let isFirstUnknownItem = true;

    if (character) {
      if (GameManager.company.currentLevel > 1) {
        $("#contextMenu").addClass("tm-staff-menu");
        isStaffMenu = true;
      } else {
        $("#contextMenu").addClass("tm-general-menu");
      }
      $("#contextMenu").prepend(tagMod.buildStaffItem(character));
    } else {
      $("#contextMenu").addClass("tm-general-menu");
    }

    $("#contextMenu .contextMenuItem")
      .removeClass("contextMenuItem contextMenuButton showState")
      .addClass("btn-tm-icon" + (isStaffMenu ? " btn-tm-icon-only" : ""));

    $("#contextMenu .btn-tm-icon").each(function (buttonIndex) {
      if (buttonIndex >= menuItems.length) {
        return;
      }

      const button = $(this);
      const menuItem = menuItems[buttonIndex];
      const iconPath = menuItem.icon || menuItem.label;
      let label = menuItem.label;
      let iconName = "";
      let buttonClass = "";
      let isUnknown = false;

      switch (iconPath) {
        case "./images/context menu icons/icon_new_game.svg":
          iconName = "plus";
          label = "New Game".localize();
          buttonClass = "newGameButton btn-moss-green";
          break;
        case "./images/context menu icons/icon_sequel.svg":
          iconName = "plusPlus";
          label = "Sequel".localize();
          buttonClass = "sequelButton btn-moss-green";
          break;
        case "./images/context menu icons/icon_contract.svg":
          iconName = "triBars";
          label = "Contracts".localize();
          buttonClass = "contractButton btn-intense-orange";
          break;
        case "./images/context menu icons/icon_game_history.svg":
          iconName = "hourglass";
          label = "Game History".localize();
          buttonClass = "gameHistoryButton btn-purple-blue";
          break;
        case "./images/context menu icons/icon_search.svg":
          iconName = "rndBottleWhite";
          label = "Start Research".localize();
          buttonClass = "researchButton btn-research-blue";
          break;
        case "./images/context menu icons/icon_customengine.svg":
          iconName = "gearWheel";
          label = "Engine Development".localize();
          buttonClass = "ctxEngineButton btn-hot-pink";
          break;
        case "./images/context menu icons/icon_train.svg":
          iconName = "ribbon";
          label = "Train".localize();
          buttonClass = "trainButton btn-ice-teal";
          break;
        case "./images/context menu icons/icon_staff_fire.svg":
          iconName = "flame";
          label = "Fire".localize();
          buttonClass = "fireButton btn-deep-red";
          break;
        case "./images/context menu icons/icon_vacation.svg":
          iconName = "beachBall";
          label = "Send on Vacation".localize();
          buttonClass = "vacationButton btn-pumpkin-yellow";
          break;
        case "./images/context menu icons/icon_marketing.svg":
          iconName = "star";
          label = "Marketing".localize();
          buttonClass = "marketingButton btn-gold";
          break;
        case "./images/context menu icons/icon_publishingdeal.svg":
          iconName = "doubleMoneySign";
          label = "Publisher Deals".localize();
          buttonClass = "publishingButton btn-velvet-red";
          break;
        case "./images/context menu icons/icon_patch.svg":
          iconName = "chip";
          label = "Develop Patch".localize();
          buttonClass = "patchButton btn-light-purple-blue";
          break;
        case "./images/workstation/icon_workstation.svg":
          iconName = "computer";
          buttonClass = "btn-ice-teal";
          break;
        case "./images/context menu icons/icon_cloud_up.svg":
          iconName = "chevron";
          label = "Upload".localize();
          buttonClass = "uploadButton btn-ice-teal";
          break;
        case "./images/context menu icons/icon_cloud_down.svg":
          iconName = "chevron";
          label = "Download".localize();
          buttonClass = "downloadButton btn-moss-green";
          break;
        case "./images/context menu icons/icon_save_delete.svg":
          iconName = "x";
          label = "Delete".localize();
          buttonClass = "deleteButton btn-velvet-red";
          break;
        case "Start Project...".localize():
          iconName = "rndBottleWhite";
          label = "Start Research".localize();
          buttonClass = "rndResearchButton btn-research-blue";
          break;
        case "Cancel Project...".localize():
          iconName = "x";
          label = "Cancel Project".localize();
          buttonClass = "rndCancelButton btn-velvet-red";
          break;
        case "Develop Console...".localize():
          iconName = "console";
          label = "Develop Console".localize();
          buttonClass = "developConsoleButton btn-ice-teal";
          break;
        case "Take off market".localize():
          iconName = "x";
          label = "Take Off Market".localize();
          buttonClass = "takeOffMarketButton btn-velvet-red";
          break;
        case "./images/context menu icons/icon_expansion_pack.svg":
          iconName = "expansion";
          label = "Develop Expansion Pack".localize();
          buttonClass = "expansionPackButton btn-feature-blue";
          break;
        default:
          isUnknown = true;
      }

      if (!isUnknown) {
        button
          .find(".iconContainer")
          .html('<img src="' + MOD_DIR + "Img/SVG/tag-" + iconName + '.svg" />');
      }

      button.find(".label").text(label);
      button.addClass(buttonClass);

      if (isUnknown) {
        button.removeClass("btn-tm-icon-only").addClass("btn-tm-context-unknown");
        if (isFirstUnknownItem) {
          if (isStaffMenu) {
            button.css("margin-top", "60px");
          }
          isFirstUnknownItem = false;
        }
      }
    });
  };

  const baseCloseContextMenu = UI.closeContextMenu.bind(UI);
  UI.closeContextMenu = function (menuElement, keepOpen) {
    baseCloseContextMenu();
    if (!menuElement) {
      menuElement = $("#contextMenu");
    }
    if (menuElement) {
      menuElement.remove();
    }
  };
}
