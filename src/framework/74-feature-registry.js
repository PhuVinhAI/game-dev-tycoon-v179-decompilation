/**
 * Extension point for new core features (research items, platforms, missions, etc.).
 * Register from dev-mods or patched modules — hooks are no-ops until wired in gameplay code.
 */
var FeatureRegistry = {};
(function() {
  var registry = FeatureRegistry;
  registry._entries = [];

  registry.register = function(entry) {
    if (!entry || !entry.id) {
      Logger.LogError('FeatureRegistry.register: entry must have id');
      return;
    }
    if (registry._entries.some(function(e) { return e.id === entry.id; })) {
      Logger.LogInfo('FeatureRegistry: skipping duplicate id ' + entry.id);
      return;
    }
    registry._entries.push(entry);
    if (entry.onRegister) entry.onRegister();
  };

  registry.getAll = function() { return registry._entries.slice(); };

  registry.applyResearch = function(company) {
    registry._entries.forEach(function(e) {
      if (e.research && e.research.canSee && e.research.canSee(company)) {
        Research[e.research.id] = e.research;
      }
    });
  };
})();
