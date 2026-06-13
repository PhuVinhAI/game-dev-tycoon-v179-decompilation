/**
 * tech-industry-tycoon-core smoke-test mod.
 * Deployed to game/mods/techtycoon-quickTest on each build.
 *
 * Enable in-game: Mod API + this mod → restart game.
 */
(function () {
  var STARTING_CASH = 500000;
  var TAG = '[techtycoon-quickTest]';

  function log() {
    if (typeof console !== 'undefined' && console.log) {
      console.log.apply(console, arguments);
    }
  }

  function onReady() {
    log(TAG, 'active — core dev build');
    if (typeof PlatformShim !== 'undefined' && PlatformShim.getFullVersionString) {
      log(TAG, 'build:', PlatformShim.getFullVersionString());
    }

    TechTycoon.on(TechTycoon.eventKeys.saves.newGame, function () {
      var c = GameManager.company;
      if (!c) return;
      c.cash = STARTING_CASH;
      GameManager.setGameSpeed('fast');
      log(TAG, 'new game — cash', STARTING_CASH, '| keys: ` pause, 4/5 turbo, S save, L reload');
    });

    TechTycoon.on(TechTycoon.eventKeys.saves.loaded, function () {
      GameManager.setGameSpeed('fast');
      log(TAG, 'save loaded — fast speed');
    });

    TechTycoon.on(TechTycoon.eventKeys.mod.loadError, function (e) {
      log(TAG, 'mod load error', e);
    });
  }

  if (typeof TechTycoon !== 'undefined') {
    onReady();
  } else {
    log(TAG, 'TechTycoon missing — is techtycoon-modAPI enabled?');
  }
})();
