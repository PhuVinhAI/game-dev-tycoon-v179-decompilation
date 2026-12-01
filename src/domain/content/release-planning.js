/**
 * ReleasePlanning — dữ liệu và công thức cho tính năng cấu hình phát hành game.
 *
 * Global: ReleasePlanning.
 *
 * Dữ liệu storefront được gắn theo platform id (PC, iOS, Android, Switch,
 * PlayStation, Xbox, VR). Dữ liệu region là preset vùng với coverage.
 *
 * Công thức MVP:
 *   storefrontReach = highestReach + sum(otherReach * 0.35), cap 1.25
 *   regionReach = sum(coverage), cap 1.00 (Worldwide = 1.00)
 *   timingFactor: 0 tuần 1.00; 1-4 tuần 1.03 nếu có hype; 5-12 tuần 1.05 nếu
 *   có hype; 13-24 tuần 0.95; penalty -0.05 nếu đã release game trong 4 tuần
 *   gần nhất; hype decay nếu schedule quá lâu.
 */
"use strict";
var ReleasePlanning = {};
(function() {
  ReleasePlanning.storefrontsByPlatform = {
    PC: [
      { id: "steam", name: "Steam", reachWeight: 1 },
      { id: "epic", name: "Epic Games Store", reachWeight: 0.35 },
      { id: "gog", name: "GOG.com", reachWeight: 0.18 },
      { id: "microsoft", name: "Microsoft Store", reachWeight: 0.2 },
      { id: "itchio", name: "itch.io", reachWeight: 0.08 }
    ],
    iOS: [
      { id: "appstore", name: "App Store", reachWeight: 1 }
    ],
    Android: [
      { id: "googleplay", name: "Google Play", reachWeight: 1 },
      { id: "amazon", name: "Amazon Appstore", reachWeight: 0.12 },
      { id: "samsung", name: "Samsung Galaxy Store", reachWeight: 0.18 },
      { id: "huawei", name: "Huawei AppGallery", reachWeight: 0.2 },
      { id: "taptap", name: "TapTap", reachWeight: 0.1 }
    ],
    Switch: [
      { id: "nintendoeshop", name: "Nintendo eShop", reachWeight: 1 }
    ],
    PlayStation: [
      { id: "playstationstore", name: "PlayStation Store", reachWeight: 1 }
    ],
    Xbox: [
      { id: "xboxstore", name: "Xbox Store / Microsoft Store", reachWeight: 1 }
    ],
    VR: [
      { id: "steamvr", name: "SteamVR", reachWeight: 0.45 },
      { id: "metahorizon", name: "Meta Horizon Store", reachWeight: 0.5 },
      { id: "playstationstore", name: "PlayStation Store", reachWeight: 0.35 }
    ]
  };

  ReleasePlanning.platformIdToStorefrontGroup = function(platformId) {
    var aliases = { iPhone: "iOS", iPad: "iOS", Surface: "PC", Ouya: "Android", SteamDeck: "PC" };
    platformId = aliases[platformId] || platformId;
    if (platformId === "PC" || platformId === "SteamDeck") return "PC";
    if (platformId === "iOS") return "iOS";
    if (platformId === "Android" || platformId === "Ouya") return "Android";
    if (platformId === "VR") return "VR";
    if (["Switch", "Switch2", "NES", "SNES", "N64", "GameCube", "Wii", "WiiU", "GameBoy", "NDS", "3DS"].indexOf(platformId) !== -1) return "Switch";
    if (["PS1", "PS2", "PS3", "PS4", "PS5", "PSP", "PSVita"].indexOf(platformId) !== -1) return "PlayStation";
    if (["Xbox", "Xbox360", "XboxOne", "XboxSeriesX"].indexOf(platformId) !== -1) return "Xbox";
    return "PC";
  };

  ReleasePlanning.getStorefrontGroupForPlatform = function(platform) {
    return platform && platform.id ? ReleasePlanning.platformIdToStorefrontGroup(platform.id) : "PC";
  };

  ReleasePlanning.getStorefrontsForPlatform = function(platform) {
    var group = ReleasePlanning.getStorefrontGroupForPlatform(platform);
    return ReleasePlanning.storefrontsByPlatform[group] || [];
  };

  ReleasePlanning.getStorefrontsForGame = function(game) {
    var result = [];
    if (!game || !game.platforms) return result;
    for (var i = 0; i < game.platforms.length; i++) {
      var platform = game.platforms[i];
      var group = ReleasePlanning.getStorefrontGroupForPlatform(platform);
      var storefronts = ReleasePlanning.storefrontsByPlatform[group];
      if (storefronts) {
        for (var j = 0; j < storefronts.length; j++) {
          var storefront = storefronts[j];
          if (!result.some(function(item) { return item.id === storefront.id })) result.push(storefront);
        }
      }
    }
    return result;
  };

  ReleasePlanning.getStorefrontById = function(storefrontId) {
    for (var group in ReleasePlanning.storefrontsByPlatform) {
      if (!ReleasePlanning.storefrontsByPlatform.hasOwnProperty(group)) continue;
      var storefronts = ReleasePlanning.storefrontsByPlatform[group];
      for (var i = 0; i < storefronts.length; i++) if (storefronts[i].id === storefrontId) return storefronts[i];
    }
    return null;
  };

  ReleasePlanning.regions = [
    { id: "northAmerica", name: "North America", coverage: 0.28 },
    { id: "europe", name: "Europe / UK", coverage: 0.3 },
    { id: "japan", name: "Japan", coverage: 0.1 },
    { id: "southKorea", name: "South Korea", coverage: 0.06 },
    { id: "china", name: "China", coverage: 0.18 },
    { id: "southEastAsia", name: "Southeast Asia", coverage: 0.1 },
    { id: "latinAmerica", name: "Latin America", coverage: 0.1 },
    { id: "australia", name: "Australia / New Zealand", coverage: 0.03 },
    { id: "mena", name: "Middle East / North Africa", coverage: 0.05 },
    { id: "worldwide", name: "Worldwide", coverage: 1 }
  ];

  ReleasePlanning.getRegionById = function(regionId) {
    return ReleasePlanning.regions.first(function(region) { return region.id === regionId }) || null;
  };

  ReleasePlanning.calculateStorefrontReach = function(selectedStorefrontIds) {
    if (!selectedStorefrontIds || selectedStorefrontIds.length === 0) return 0;
    var storefronts = [];
    for (var i = 0; i < selectedStorefrontIds.length; i++) {
      var storefront = ReleasePlanning.getStorefrontById(selectedStorefrontIds[i]);
      storefront && storefronts.push(storefront);
    }
    if (storefronts.length === 0) return 0;
    storefronts.sort(function(a, b) { return b.reachWeight - a.reachWeight });
    var reach = storefronts[0].reachWeight;
    for (var i = 1; i < storefronts.length; i++) reach += storefronts[i].reachWeight * 0.35;
    return Math.min(reach, 1.25);
  };

  ReleasePlanning.calculateRegionReach = function(selectedRegionIds) {
    if (!selectedRegionIds || selectedRegionIds.length === 0) return 0;
    if (selectedRegionIds.indexOf("worldwide") !== -1) return 1;
    var coverage = 0;
    for (var i = 0; i < selectedRegionIds.length; i++) {
      var region = ReleasePlanning.getRegionById(selectedRegionIds[i]);
      region && (coverage += region.coverage);
    }
    return Math.min(coverage, 1);
  };

  ReleasePlanning.getWeeksUntilRelease = function(company, plan) {
    var currentWeek = company && company.currentWeek ? company.currentWeek : 0;
    if (!plan || plan.releaseMode !== "scheduled") return 0;
    if (plan.weeksUntilRelease) return parseInt(plan.weeksUntilRelease, 10);
    if (plan.scheduledWeek) return Math.max(0, parseInt(plan.scheduledWeek, 10) - Math.floor(currentWeek));
    return 0;
  };

  ReleasePlanning.calculateScheduledWeek = function(company, weeksUntilRelease) {
    var currentWeek = company && company.currentWeek ? Math.floor(company.currentWeek) : 0;
    weeksUntilRelease = parseInt(weeksUntilRelease, 10);
    return currentWeek + weeksUntilRelease;
  };

  ReleasePlanning.calculateTimingFactor = function(game, company, releaseMode, scheduledWeek, weeksUntilRelease) {
    var currentWeek = company && company.currentWeek ? company.currentWeek : 0;
    var plan = {
      releaseMode: releaseMode,
      scheduledWeek: scheduledWeek,
      weeksUntilRelease: weeksUntilRelease
    };
    var weeksFromNow = ReleasePlanning.getWeeksUntilRelease(company, plan);
    var base = 1;
    if (0 === weeksFromNow) base = 1;
    else if (4 >= weeksFromNow) base = game && game.hypePoints > 0 ? 1.03 : 1;
    else if (12 >= weeksFromNow) base = game && game.hypePoints > 0 ? 1.05 : 1;
    else if (24 >= weeksFromNow) base = 0.95;
    else base = 0.95;

    var recentPenalty = 0;
    if (company && company.gameLog) {
      for (var i = 0; i < company.gameLog.length; i++) {
        var released = company.gameLog[i];
        if (released.releaseWeek > currentWeek - 4 && released.releaseWeek <= currentWeek) {
          recentPenalty = 0.05;
          break;
        }
      }
    }

    var hypeDecay = 1;
    if (weeksFromNow > 12) hypeDecay = Math.max(0.7, 1 - (weeksFromNow - 12) * 0.015);

    var factor = Math.max(0.5, (base - recentPenalty) * hypeDecay);
    return Math.roundToDecimals(factor, 3);
  };

  ReleasePlanning.calculateReleaseCost = function(game, plan) {
    if (!plan) return 0;
    var storefronts = plan.storefronts || [];
    var regions = plan.regions || [];
    var cost = 0;
    for (var i = 0; i < regions.length; i++) {
      var region = ReleasePlanning.getRegionById(regions[i]);
      if (region) cost += region.id === "worldwide" ? 8E4 : 2E4 * region.coverage;
    }
    cost += storefronts.length * 5E3;
    return Math.floor(cost);
  };

  ReleasePlanning.getDefaultReleasePlan = function(game) {
    var storefronts = [];
    if (game && game.platforms) {
      for (var i = 0; i < game.platforms.length; i++) {
        var platform = game.platforms[i];
        var group = ReleasePlanning.getStorefrontGroupForPlatform(platform);
        var groupStorefronts = ReleasePlanning.storefrontsByPlatform[group];
        if (groupStorefronts && groupStorefronts.length > 0) {
          var primary = groupStorefronts[0];
          if (storefronts.indexOf(primary.id) === -1) storefronts.push(primary.id);
        }
      }
    }
    return {
      storefronts: storefronts,
      regions: ["worldwide"],
      releaseMode: "now",
      scheduledWeek: 0,
      weeksUntilRelease: 0,
      configuredWeek: game && game.configuredWeek ? game.configuredWeek : 0
    };
  };

  ReleasePlanning.validateReleasePlan = function(game, plan) {
    var errors = [];
    if (!plan) return ["No release plan".localize()];
    if (!plan.storefronts || plan.storefronts.length === 0) errors.push("Select at least one storefront".localize());
    if (!plan.regions || plan.regions.length === 0) errors.push("Select at least one region".localize());
    if (plan.releaseMode === "scheduled") {
      var currentWeek = GameManager && GameManager.company ? Math.floor(GameManager.company.currentWeek) : 0;
      var weeksUntilRelease = ReleasePlanning.getWeeksUntilRelease(GameManager && GameManager.company ? GameManager.company : null, plan);
      var scheduledWeek = plan.scheduledWeek ? parseInt(plan.scheduledWeek, 10) : currentWeek + weeksUntilRelease;
      if (!weeksUntilRelease || weeksUntilRelease < 1 || weeksUntilRelease > 24 || !scheduledWeek || scheduledWeek <= currentWeek || scheduledWeek > currentWeek + 24) errors.push("Select a valid release week".localize())
    }
    if (game && game.platforms) {
      for (var i = 0; i < game.platforms.length; i++) {
        var platform = game.platforms[i];
        var group = ReleasePlanning.getStorefrontGroupForPlatform(platform);
        var groupStorefronts = ReleasePlanning.storefrontsByPlatform[group];
        if (!groupStorefronts) continue;
        var hasForPlatform = false;
        for (var j = 0; j < groupStorefronts.length; j++) {
          if (plan.storefronts.indexOf(groupStorefronts[j].id) !== -1) { hasForPlatform = !0; break; }
        }
        if (!hasForPlatform) errors.push("Select a storefront for {0}".localize().format(platform.name));
      }
    }
    return errors;
  };

  ReleasePlanning.ensureReleasePlan = function(game) {
    if (!game.releasePlan) game.releasePlan = ReleasePlanning.getDefaultReleasePlan(game);
    return game.releasePlan;
  };

  ReleasePlanning.calculateReleaseFactor = function(game, company) {
    var plan = ReleasePlanning.ensureReleasePlan(game);
    var storefrontReach = ReleasePlanning.calculateStorefrontReach(plan.storefronts);
    var regionReach = ReleasePlanning.calculateRegionReach(plan.regions);
    var timingFactor = ReleasePlanning.calculateTimingFactor(game, company, plan.releaseMode, plan.scheduledWeek, plan.weeksUntilRelease);
    return Math.roundToDecimals(storefrontReach * regionReach * timingFactor, 3);
  };
})();
