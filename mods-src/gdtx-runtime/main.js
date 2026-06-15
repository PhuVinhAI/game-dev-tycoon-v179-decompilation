/**
 * GDTX Runtime - tầng hỗ trợ mod nhóm 2.
 *
 * Mod này cố ý chưa đổi gameplay. Nó tạo namespace dùng chung và helper wrap
 * an toàn cho các mod patch runtime về sau.
 */
(function () {
  var root = typeof window !== 'undefined' ? window : global;
  var GDTX = root.GDTX = root.GDTX || {};

  GDTX.version = '0.1.0';
  GDTX.patches = GDTX.patches || [];

  GDTX.log = function () {
    if (typeof console !== 'undefined' && console.log) {
      var args = Array.prototype.slice.call(arguments);
      args.unshift('[GDTX]');
      console.log.apply(console, args);
    }
  };

  GDTX.wrap = function (owner, methodName, wrapper, patchId) {
    if (!owner) throw new Error('GDTX.wrap owner missing for ' + methodName);
    var original = owner[methodName];
    if (typeof original !== 'function') {
      throw new Error('GDTX.wrap target is not a function: ' + methodName);
    }

    owner[methodName] = function () {
      return wrapper.call(this, original, arguments);
    };

    GDTX.patches.push({
      id: patchId || methodName,
      method: methodName,
      time: Date.now()
    });

    return original;
  };

  GDTX.getCompanyState = function (key, defaults) {
    var company = GameManager && GameManager.company;
    if (!company) return null;
    company.flags = company.flags || {};
    company.flags[key] = company.flags[key] || defaults || {};
    return company.flags[key];
  };

  if (typeof GDT !== 'undefined' && GDT.eventKeys && GDT.on) {
    GDT.on(GDT.eventKeys.saves.newGame, function () {
      GDTX.log('new game');
    });

    GDT.on(GDT.eventKeys.saves.loaded, function () {
      GDTX.log('save loaded');
    });
  }

  GDTX.log('runtime ready', GDTX.version);
})();
