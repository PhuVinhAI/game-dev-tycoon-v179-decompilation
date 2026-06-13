$(function() {
  var isTagMainMenuOpen = false;
  var mainMenuIcons = [
    { cls: "continueButton", img: "chevron.png" },
    { cls: "newButton", img: "plus.png" },
    { cls: "saveButton", img: "save.png" },
    { cls: "loadButton", img: "load.png" },
    { cls: "settingsButton", img: "gear.png" },
    { cls: "modsButton", img: "mods.png" },
    { cls: "highscoreButton", img: "star.png" },
    { cls: "achievementsButton", img: "badge.png" },
    { cls: "helpButton", img: "questionmark.png" },
    { cls: "exitButton", img: "x.png" }
  ];

  moveMainMenuIntoSplash();
  prependMainMenuIcons(mainMenuIcons);
  bindSplashClickGuard();
  installMainMenuToggle();

  UI.toggleMainMenu();
  $("#splashScreen").attr("id", "splashScreenTM");
  appendHiddenSplashHost();
  bindFloatingPanelClose();

  function moveMainMenuIntoSplash() {
    $("#mainMenu").appendTo("#splashScreen");
    $("#mainMenu").removeClass("windowBorder tallWindow").show();
    $("#isAGameTycoonLabel, #gameReadyLabel").remove();
  }

  function prependMainMenuIcons(icons) {
    for (var iconIndex = 0; iconIndex < icons.length; iconIndex++) {
      var icon = icons[iconIndex];
      $("#mainMenu ." + icon.cls).prepend(
        '<div class="iconContainer"><img src="' + MOD_DIR + "Img/MainMenuIcons/" + icon.img + '"></div>'
      );
    }
  }

  function bindSplashClickGuard() {
    document.getElementById("splashScreen").addEventListener("click", function(event) {
      if ($(event.target).closest(".btn-tm-icon").length == 0) {
        event.stopImmediatePropagation();
        event.stopPropagation();
      }
    }, true);

    $("#splashScreen").on("click", ".btn-tm-icon", function(event) {
      event.stopPropagation();
    });
  }

  function installMainMenuToggle() {
    UI.toggleMainMenu = function() {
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
    var menu = $("#mainMenu");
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
    var continueButton = menu.find(".continueButton");
    if (GameManager.company || SplashScreen.isVisible() && GameManager.getGameToContinue()) {
      continueButton.removeClass("disabled");
      continueButton.clickExclOnce(function() {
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
    menu.find(".newButton").clickExclOnce(function() {
      Sound.click();
      GameManager.resume(true, true);
      if (!SplashScreen.isVisible()) UI.hideAboutBadge();
      closeTagMainMenu();
      GameManager.startNewGame();
    });
  }

  function bindSaveButton(menu) {
    var saveButton = menu.find(".saveButton");
    if (GameManager.company) {
      saveButton.removeClass("disabled");
      saveButton.clickExclOnce(function() {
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
    menu.find(".loadButton").click(function() {
      Sound.click();
      GameManager.openLoadView();
      $("#loadViewContent").on("click", ".loadSaveButton", function() {
        closeTagMainMenu();
      });
    });
  }

  function bindPanelButtons(menu) {
    menu.find(".highscoreButton").clickExclOnce(function() {
      Sound.click();
      UI.toggleHighScorePanel();
    });
    menu.find(".achievementsButton").clickExclOnce(function() {
      Sound.click();
      UI.toggleAchievementPanel();
    });
    menu.find(".settingsButton").click(function() {
      Sound.click();
      UI.toggleSettingsPanel();
    });
    if (!PlatformShim.ISWIN8) {
      menu.find(".modsButton").click(function() {
        Sound.click();
        UI.toggleModsPanel();
      });
    }
    menu.find(".helpButton").click(function() {
      Sound.click();
      UI.toggleHelpPanel();
    });
    menu.find(".version").text((GameFlags.G782 ? "V" : "v") + PlatformShim.getVersion());
  }

  function bindExitButton(menu) {
    var exitButton = menu.find(".exitButton");
    if (PlatformShim.ISWIN8) {
      exitButton.hide();
    } else {
      exitButton.clickExclOnce(function() {
        Sound.click();
        window.close();
      });
    }
  }

  function showSplashLayer() {
    var splashLayer = $("#splashScreen");
    if (splashLayer.length == 0) appendHiddenSplashHost();
    $("#splashScreenTM").fadeIn("slow");
    splashLayer.show();
    $("body").removeClass("splash-screen-closed");
  }

  function closeTagMainMenu() {
    $("#splashScreenTM").fadeOut("slow");
    $("#splashScreen").hide();
    $("body").addClass("splash-screen-closed");
    isTagMainMenuOpen = false;
  }

  function appendHiddenSplashHost() {
    $("body").append('<div id="splashScreen" style="position: absolute; top: 5000px;"></div>');
  }

  function bindFloatingPanelClose() {
    $("#achievementsPanel, #highScorePanel").click(function() {
      var menu = $("#mainMenu");
      if (UI._isAchievementsPanelVisible) {
        UI.toggleAchievementPanel();
        if (GameManager.company) closeTagMainMenu();
        else menu.find(".achievementsButton").clickExclOnce(function() {
          Sound.click();
          UI.toggleAchievementPanel();
        });
      }

      if (UI._isHighScorePanelVisible) {
        UI.toggleHighScorePanel();
        if (GameManager.company) closeTagMainMenu();
        else menu.find(".highscoreButton").clickExclOnce(function() {
          Sound.click();
          UI.toggleHighScorePanel();
        });
      }
    });
  }
});
