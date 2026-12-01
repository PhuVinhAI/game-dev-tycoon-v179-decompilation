import { MOD_DIR, tagMod } from "./state.js";

export function installMainMenu() {
  let isTagMainMenuOpen = false;
  const mainMenuIcons = [
    { cls: "continueButton", img: "chevron.png" },
    { cls: "newButton", img: "plus.png" },
    { cls: "saveButton", img: "save.png" },
    { cls: "loadButton", img: "load.png" },
    { cls: "settingsButton", img: "gear.png" },
    { cls: "modsButton", img: "mods.png" },
    { cls: "highscoreButton", img: "star.png" },
    { cls: "achievementsButton", img: "badge.png" },
    { cls: "helpButton", img: "questionmark.png" },
    { cls: "exitButton", img: "x.png" },
  ];

  moveMainMenuIntoSplash();
  prependMainMenuIcons(mainMenuIcons);
  installMainMenuToggle();

  tagMod.showMainMenu = openTagMainMenu;
  tagMod.closeMainMenu = closeTagMainMenu;
  bindFloatingPanelClose();

  function moveMainMenuIntoSplash() {
    $("#mainMenu").appendTo("#splashScreen");
    $("#mainMenu").removeClass("windowBorder tallWindow").show();
  }

  function prependMainMenuIcons(icons) {
    for (let iconIndex = 0; iconIndex < icons.length; iconIndex++) {
      let icon = icons[iconIndex];
      $("#mainMenu ." + icon.cls).prepend(
        '<div class="iconContainer"><img src="' + MOD_DIR + "Img/MainMenuIcons/" + icon.img + '"></div>'
      );
    }
  }

  function installMainMenuToggle() {
    UI.toggleMainMenu = function () {
      if (UI.isMainMenuDisabled()) return;

      if (isTagMainMenuOpen) {
        if (GameManager.company) {
          closeTagMainMenu();
          GameManager.resume(true, true);
        }
        return;
      }

      openTagMainMenu();
    };
  }

  function openTagMainMenu() {
    UI.closePanels();
    const menu = $("#mainMenu");
    bindContinueButton(menu);
    bindNewButton(menu);
    bindSaveButton(menu);
    bindLoadButton(menu);
    bindPanelButtons(menu);
    bindExitButton(menu);
    showSplashLayer();
    GameManager.pause(true, true);
    isTagMainMenuOpen = true;
  }

  function bindContinueButton(menu) {
    const continueButton = menu.find(".continueButton");
    if (GameManager.company || (SplashScreen.isVisible() && GameManager.getGameToContinue())) {
      continueButton.removeClass("disabled");
      continueButton.clickExclOnce(function () {
        Sound.click();
        closeTagMainMenu();
        if (GameManager.company) GameManager.resume(true, true);
        else GameManager.continueGame();
      });
    } else {
      continueButton.addClass("disabled");
      continueButton.clickExclOnce();
    }
  }

  function bindNewButton(menu) {
    menu.find(".newButton").clickExclOnce(function () {
      Sound.click();
      GameManager.resume(true, true);
      if (!SplashScreen.isVisible()) UI.hideAboutBadge();
      closeTagMainMenu();
      GameManager.startNewGame();
    });
  }

  function bindSaveButton(menu) {
    const saveButton = menu.find(".saveButton");
    if (GameManager.company) {
      saveButton.removeClass("disabled");
      saveButton.clickExclOnce(function () {
        Sound.click();
        closeTagMainMenu();
        GameManager.saveActualGame();
        GameManager.resume(true, true);
      });
    } else {
      saveButton.addClass("disabled");
      saveButton.clickExclOnce();
    }
  }

  function bindLoadButton(menu) {
    menu
      .find(".loadButton")
      .off("click.tagMenu")
      .on("click.tagMenu", function () {
        Sound.click();
        GameManager.openLoadView();
        $("#loadViewContent")
          .off("click.tagMenu", ".loadSaveButton")
          .on("click.tagMenu", ".loadSaveButton", function () {
            closeTagMainMenu();
          });
      });
  }

  function bindPanelButtons(menu) {
    menu.find(".highscoreButton").clickExclOnce(function () {
      Sound.click();
      UI.toggleHighScorePanel();
    });
    menu.find(".achievementsButton").clickExclOnce(function () {
      Sound.click();
      UI.toggleAchievementPanel();
    });
    menu
      .find(".settingsButton")
      .off("click.tagMenu")
      .on("click.tagMenu", function () {
        Sound.click();
        UI.toggleSettingsPanel();
      });
    const modsButton = menu.find(".modsButton").off("click.tagMenu");
    if (
      !PlatformShim.ISWIN8 &&
      (PlatformShim.IS_MOBILE_WEBVIEW || (PlatformShim.hasNode && PlatformShim.hasNode()))
    ) {
      modsButton.show().on("click.tagMenu", function () {
        Sound.click();
        UI.toggleModsPanel();
      });
    } else {
      modsButton.hide();
    }
    menu
      .find(".helpButton")
      .off("click.tagMenu")
      .on("click.tagMenu", function () {
        Sound.click();
        UI.toggleHelpPanel();
      });
    menu.find(".version").text((GameFlags.G782 ? "V" : "v") + PlatformShim.getVersion());
  }

  function bindExitButton(menu) {
    const exitButton = menu.find(".exitButton");
    if (PlatformShim.ISWIN8 || !PlatformShim.hasNode || !PlatformShim.hasNode()) {
      exitButton.hide();
    } else {
      exitButton.clickExclOnce(function () {
        Sound.click();
        window.close();
      });
    }
  }

  function showSplashLayer() {
    $("#splashScreen").stop(true, true).fadeIn("slow");
    $("body").removeClass("splash-screen-closed");
  }

  function closeTagMainMenu() {
    $("#splashScreen").stop(true, true).fadeOut("slow");
    $("body").addClass("splash-screen-closed");
    isTagMainMenuOpen = false;
  }

  function bindFloatingPanelClose() {
    $("#achievementsPanel, #highScorePanel").click(function () {
      const menu = $("#mainMenu");
      if (UI._isAchievementsPanelVisible) {
        UI.toggleAchievementPanel();
        if (GameManager.company) closeTagMainMenu();
        else
          menu.find(".achievementsButton").clickExclOnce(function () {
            Sound.click();
            UI.toggleAchievementPanel();
          });
      }

      if (UI._isHighScorePanelVisible) {
        UI.toggleHighScorePanel();
        if (GameManager.company) closeTagMainMenu();
        else
          menu.find(".highscoreButton").clickExclOnce(function () {
            Sound.click();
            UI.toggleHighScorePanel();
          });
      }
    });
  }
}
