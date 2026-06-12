/**
 * gdt-core decompile smoke-test mod.
 * Deployed to game/mods/gdt-quickTest on each build.
 *
 * Enable in-game: Mod API + this mod → restart game.
 */
(function () {
  var STARTING_CASH = 500000;
  var TAG = '[gdt-quickTest]';

  function log() {
    if (typeof console !== 'undefined' && console.log) {
      console.log.apply(console, arguments);
    }
  }

  function onReady() {
    log(TAG, 'active — decompile dev build');
    if (typeof PlatformShim !== 'undefined' && PlatformShim.getFullVersionString) {
      log(TAG, 'build:', PlatformShim.getFullVersionString());
    }

    GDT.on(GDT.eventKeys.saves.newGame, function () {
      var c = GameManager.company;
      if (!c) return;
      c.cash = STARTING_CASH;
      GameManager.setGameSpeed('fast');
      log(TAG, 'new game — cash', STARTING_CASH, '| keys: ` pause, 4/5 turbo, S save, L reload');
    });

    GDT.on(GDT.eventKeys.saves.loaded, function () {
      GameManager.setGameSpeed('fast');
      log(TAG, 'save loaded — fast speed');
    });

    GDT.on(GDT.eventKeys.mod.loadError, function (e) {
      log(TAG, 'mod load error', e);
    });
  }

  if (typeof GDT !== 'undefined') {
    onReady();
  } else {
    log(TAG, 'GDT missing — is gdt-modAPI enabled?');
  }
})();
