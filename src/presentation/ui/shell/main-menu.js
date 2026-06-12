/**
 * Main menu (dialog ESC/nút menu) — gắn handler cho các nút: Continue, New,
 * Save, Load, Highscore, Achievements, Settings, Mods (trừ Win8), Help, Exit.
 * Mở menu = pause game; đóng = resume. Continue/Save bị mờ khi không khả dụng.
 * Tùy GameFlags: RCLICK_MENU (chuột phải mở menu), ESC_MENU (phím ESC).
 */
(function() {
  GameFlags.RCLICK_MENU && document.addEventListener("contextmenu", function(event) { event.preventDefault();
    UI.toggleMainMenu(); return !1 }, !1);
  GameFlags.ESC_MENU && window.addEventListener("keydown", function(event) { if (27 == event.which && !event.defaultPrevented) return UI.toggleMainMenu(), event.preventDefault(), !1 }, !1);
  var menuDisabled = !1;
  UI.disableMainMenu = function() { menuDisabled = !0 };
  UI.enableMainMenu = function() { menuDisabled = !1 };
  UI.isMainMenuDisabled = function() { return menuDisabled };
  UI.toggleMainMenu = function() {
    if (!UI.isMainMenuDisabled())
      if (isOpen) closeMenu();
      else {
        UI.closePanels();
        var menu = $("#mainMenu"),
          button = menu.find(".continueButton");
        // Continue: bật khi đang chơi hoặc ở splash mà có save để tiếp tục
        GameManager.company || SplashScreen.isVisible() && GameManager.getGameToContinue() ? (button.removeClass("disabled"), button.clickExclOnce(function() { Sound.click();
          closeMenu();
          GameManager.company || GameManager.continueGame() })) : (button.addClass("disabled"), button.clickExclOnce());
        menu.find(".newButton").clickExclOnce(function() { Sound.click();
          GameManager.resume(!0, !0);
          SplashScreen.isVisible() || UI.hideAboutBadge();
          UI.closeNewsletterWidget();
          UI.hideMainMenuBanner();
          GameManager.startNewGame() });
        button = menu.find(".saveButton");
        GameManager.company ? (button.removeClass("disabled"), button.clickExclOnce(function() { Sound.click();
          closeMenu();
          GameManager.saveActualGame() })) : (button.addClass("disabled"), button.clickExclOnce());
        menu.find(".loadButton").clickExclOnce(function() { Sound.click();
          GameManager.openLoadView();
          closeMenu() });
        menu.find(".highscoreButton").clickExclOnce(function() { Sound.click();
          UI.toggleHighScorePanel();
          closeMenu() });
        menu.find(".achievementsButton").clickExclOnce(function() { Sound.click();
          UI.toggleAchievementPanel();
          closeMenu() });
        menu.find(".settingsButton").clickExclOnce(function() {
          Sound.click();
          UI.toggleSettingsPanel();
          closeMenu()
        });
        var modsButton = menu.find(".modsButton");
        var canShowMods = !PlatformShim.ISWIN8 && (PlatformShim.IS_MOBILE_WEBVIEW || PlatformShim.hasNode && PlatformShim.hasNode());
        canShowMods ? (modsButton.show(), modsButton.clickExclOnce(function() { Sound.click();
          UI.toggleModsPanel();
          closeMenu() })) : (modsButton.hide(), modsButton.clickExclOnce());
        menu.find(".helpButton").clickExclOnce(function() { Sound.click();
          UI.toggleHelpPanel();
          closeMenu() });
        menu.find(".version").text((GameFlags.G782 ? "V" : "v") + PlatformShim.getVersion());
        var exitButton = menu.find(".exitButton");
        PlatformShim.ISWIN8 ? exitButton.hide() : exitButton.clickExclOnce(function() { Sound.click();
          window.close() });
        GameManager.pause(!0, !0);
        $("#mainMenu").gdDialog({
          popout: !0,
          close: !0,
          zIndex: 1E4,
          onClose: function() {
            GameManager.resume(!0,
              !0);
            // Ở splash: hiện lại widget newsletter + banner; trong game: ẩn đi
            SplashScreen.isVisible() ? (UI.showNewsletterWidget(), UI.showMainMenuBanner()) : (UI.hideAboutBadge(), UI.closeNewsletterWidget());
            isOpen = !1
          },
          onOpen: function() { UI.showAboutBadge();
            UI.showNewsletterWidget();
            UI.hideMainMenuBanner() }
        });
        isOpen = !0
      }
  };
  var isOpen = !1,
    closeMenu = function() { $("#mainMenu").dialog("close");
      isOpen = !1 }
})();
