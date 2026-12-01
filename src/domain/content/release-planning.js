/**
 * Lịch mở kênh bán theo hệ máy, ngân sách khu vực và tác động lên doanh số.
 */
import { GameManager } from "../../core/game-manager.js";
import { General } from "../simulation/general.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let ReleasePlanning = {};
const retail = { id: "retail", name: "Physical Retail", reachWeight: 1, additionalReach: 0.15, cost: 2e3 };
const localShops = { id: "localShops", name: "Local Game Shops", reachWeight: 0.82, additionalReach: 0.15, cost: 1e3 };
const mailOrder = { id: "mailOrder", name: "Mail Order", reachWeight: 0.72, additionalReach: 0.1, cost: 5e2 };
const steam = { id: "steam", name: "Steam", reachWeight: 1, opens: "14/9/2" };
const playStationStore = { id: "playstationstore", name: "PlayStation Store", reachWeight: 1, opens: "17/12/4" };
const gridStore = { id: "grid", name: "Grid Store", reachWeight: 1, digital: true, cost: 2e3 };
const physicalStores = [retail, localShops, mailOrder];

ReleasePlanning.storefrontsByPlatform = {
  PC: [
    steam,
    { id: "epic", name: "Epic Games Store", reachWeight: 0.72, additionalReach: 0.16, opens: "26/12/1" },
    { id: "gog", name: "GOG.com", reachWeight: 0.68, additionalReach: 0.1, opens: "19/9/2" },
    { id: "microsoft", name: "Microsoft Store", reachWeight: 0.7, additionalReach: 0.1, opens: "21/10/3" },
    { id: "itchio", name: "itch.io", reachWeight: 0.64, additionalReach: 0.07, opens: "22/3/1" },
    ...physicalStores,
  ],
  SteamDeck: [steam],
  iOS: [{ id: "appstore", name: "App Store", reachWeight: 1, opens: "18/9/1" }],
  Android: [
    { id: "googleplay", name: "Google Play", reachWeight: 1, opens: "19/1/1" },
    { id: "amazon", name: "Amazon Appstore", reachWeight: 0.68, additionalReach: 0.12, opens: "20/3/4" },
    { id: "samsung", name: "Samsung Galaxy Store", reachWeight: 0.72, additionalReach: 0.12, opens: "19/9/3" },
    { id: "huawei", name: "Huawei AppGallery", reachWeight: 0.7, additionalReach: 0.13, opens: "26/4/3" },
    { id: "taptap", name: "TapTap", reachWeight: 0.67, additionalReach: 0.08, opens: "24/4/1" },
  ],
  Switch: [{ id: "nintendoeshop", name: "Nintendo eShop", reachWeight: 1, opens: "20/6/2" }, retail],
  PlayStation: [playStationStore, retail],
  Xbox: [
    { id: "xboxlivearcade", name: "Xbox Live Arcade", reachWeight: 0.85, opens: "14/11/1" },
    { id: "xboxstore", name: "Xbox Store / Microsoft Store", reachWeight: 1, opens: "23/8/4" },
    retail,
  ],
  VR: [
    { id: "steamvr", name: "SteamVR", reachWeight: 1, opens: "24/4/1" },
    { id: "metahorizon", name: "Meta Horizon Store", reachWeight: 0.95, additionalReach: 0.2, opens: "25/9/2" },
    playStationStore,
  ],
  custom: [gridStore, ...physicalStores],
  physical: physicalStores,
};

const storefrontGroups = {
  PC: "PC", Surface: "PC", SteamDeck: "SteamDeck",
  iOS: "iOS", iPhone: "iOS", iPad: "iOS", Android: "Android", VR: "VR",
  "3DS": "Switch", WiiU: "Switch", Switch: "Switch", Switch2: "Switch",
  PS3: "PlayStation", PS4: "PlayStation", PS5: "PlayStation", PSVita: "PlayStation",
  Xbox: "Xbox", Xbox360: "Xbox", XboxOne: "Xbox", XboxSeriesX: "Xbox",
};

ReleasePlanning.platformIdToStorefrontGroup = function (platformId) {
  return Object.hasOwn(storefrontGroups, platformId) ? storefrontGroups[platformId] : "physical";
};

ReleasePlanning.getStorefrontGroupForPlatform = function (platform) {
  return platform?.isCustom ? "custom" : ReleasePlanning.platformIdToStorefrontGroup(platform?.id);
};

function getPCMarketMaturity(week) {
  const start = General.getWeekFromDateString(steam.opens);
  const mature = General.getWeekFromDateString("26/1/1");
  return Math.max(0, Math.min(1, (week - start) / (mature - start)));
}

ReleasePlanning.getStorefrontsForPlatform = function (platform, week, company = GameManager.company) {
  week ??= Math.floor(company?.currentWeek ?? 0);
  const group = ReleasePlanning.getStorefrontGroupForPlatform(platform);
  const stores = (ReleasePlanning.storefrontsByPlatform[group] || []).filter((store) => {
    if (store.id === gridStore.id) return Boolean(company?.flags?.grid);
    if (store.id === "xboxstore" && ["Xbox", "Xbox360"].includes(platform.id)) return false;
    if (store.id === "xboxlivearcade" && !["Xbox", "Xbox360"].includes(platform.id)) return false;
    return !store.opens || week >= General.getWeekFromDateString(store.opens);
  });
  const digitalAdoption = group === "PC"
    ? getPCMarketMaturity(week)
    : stores.some((store) => store.opens || store.digital) ? 0.35 : 0;
  if (!digitalAdoption) return stores;
  const physicalReachFactor = 1 - 0.65 * digitalAdoption;
  return stores.map((store) => store.opens || store.digital ? store : {
    ...store,
    reachWeight: store.reachWeight * physicalReachFactor,
    additionalReach: (store.additionalReach ?? store.reachWeight) * physicalReachFactor,
  });
};

ReleasePlanning.getStorefrontsForGame = function (game, week, company = GameManager.company) {
  const result = new Map();
  for (const platform of game?.platforms || []) {
    for (const store of ReleasePlanning.getStorefrontsForPlatform(platform, week, company)) {
      result.set(store.id, store);
    }
  }
  return [...result.values()];
};

ReleasePlanning.getStorefrontById = function (storefrontId) {
  for (const group of Object.values(ReleasePlanning.storefrontsByPlatform)) {
    const store = group.find((item) => item.id === storefrontId);
    if (store) return store;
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
  { id: "worldwide", name: "Worldwide", coverage: 1 },
];

ReleasePlanning.getRegionById = function (regionId) {
  return ReleasePlanning.regions.find((region) => region.id === regionId) || null;
};

function sumStorefrontReach(stores, cap) {
  if (!stores.length) return 0;
  stores.sort((left, right) => right.reachWeight - left.reachWeight);
  const additionalReach = stores.slice(1).reduce(
    (total, store) => total + (store.additionalReach ?? store.reachWeight) * 0.35, 0
  );
  return Math.min(cap, stores[0].reachWeight + additionalReach);
}

ReleasePlanning.calculateStorefrontReach = function (selectedStorefrontIds) {
  const stores = [...new Set(selectedStorefrontIds)].map(ReleasePlanning.getStorefrontById).filter(Boolean);
  return sumStorefrontReach(stores, 1.25);
};

function platformReach(platform, selectedIds, launchWeek, company) {
  const stores = ReleasePlanning.getStorefrontsForPlatform(platform, launchWeek, company);
  const selected = stores.filter((store) => selectedIds.includes(store.id));
  const group = ReleasePlanning.getStorefrontGroupForPlatform(platform);
  const isPC = group === "PC";
  let reach = sumStorefrontReach(selected, isPC ? 1.15 : 1.2);

  if (isPC) {
    // Số cấu hình cần hỗ trợ và mức cạnh tranh tăng theo độ trưởng thành của thị trường PC.
    return reach * (1 - 0.15 * getPCMarketMaturity(launchWeek));
  }
  if (group === "VR") return reach * 1.12;
  if (["C64", "iOS", "Android", "SteamDeck"].includes(platform.id)) return reach;

  // Console có ưu đãi phân phối và thêm quảng bá trong 12 tuần đầu lên kệ.
  const debut = platform.published && !platform.isCustom
    ? General.getWeekFromDateString(platform.published)
    : -Infinity;
  const featuredLaunch = launchWeek >= debut && launchWeek < debut + 12;
  return reach * (featuredLaunch ? 1.16 : 1.08);
}

ReleasePlanning.calculateRegionReach = function (selectedRegionIds) {
  const ids = new Set(selectedRegionIds);
  if (ids.has("worldwide")) return 1;
  let coverage = 0;
  for (const id of ids) coverage += ReleasePlanning.getRegionById(id)?.coverage || 0;
  return Math.min(coverage, 1);
};

ReleasePlanning.getWeeksUntilRelease = function (company, plan) {
  if (plan?.releaseMode !== "scheduled") return 0;
  if (plan.scheduledWeek) {
    return Math.max(0, plan.scheduledWeek - Math.floor(company?.currentWeek ?? 0));
  }
  return Number(plan.weeksUntilRelease) || 0;
};

ReleasePlanning.calculateScheduledWeek = function (company, weeksUntilRelease) {
  return Math.floor(company?.currentWeek ?? 0) + Number(weeksUntilRelease);
};

ReleasePlanning.getLaunchWeek = function (company, plan) {
  const currentWeek = Math.floor(company?.currentWeek ?? 0);
  return plan?.releaseMode === "scheduled"
    ? plan.scheduledWeek || currentWeek + Number(plan.weeksUntilRelease)
    : currentWeek + 1;
};

ReleasePlanning.getCampaignBonus = function (weeks) {
  return Math.min(12, Math.max(0, weeks)) / 100;
};

ReleasePlanning.calculateTimingFactor = function (game, company, releaseMode, scheduledWeek, weeksUntilRelease) {
  const plan = { releaseMode, scheduledWeek, weeksUntilRelease };
  const launchWeek = scheduledWeek || ReleasePlanning.getLaunchWeek(company, plan);
  const prepWeeks = releaseMode === "scheduled"
    ? weeksUntilRelease || ReleasePlanning.getWeeksUntilRelease(company, plan)
    : 0;
  const campaign = ReleasePlanning.getCampaignBonus(prepWeeks);
  const recentRelease = company?.gameLog?.some((released) =>
    released !== game && released.releaseWeek > launchWeek - 4 && released.releaseWeek <= launchWeek
  );
  return Math.roundToDecimals(1 + campaign - (recentRelease ? 0.05 : 0), 3);
};

ReleasePlanning.calculateReleaseCost = function (game, plan) {
  if (!plan) return 0;
  const regions = new Set(plan.regions);
  let cost = regions.has("worldwide") ? 2e4 : 0;
  if (!regions.has("worldwide")) {
    for (const id of regions) cost += 24e3 * (ReleasePlanning.getRegionById(id)?.coverage || 0);
  }
  for (const id of new Set(plan.storefronts)) {
    const store = ReleasePlanning.getStorefrontById(id);
    if (store) cost += store.cost ?? 5e3;
  }
  return Math.round(cost);
};

ReleasePlanning.getDefaultReleasePlan = function (game, company = GameManager.company) {
  const week = Math.floor(company?.currentWeek ?? game?.configuredWeek ?? 0);
  const storefronts = new Set();
  for (const platform of game?.platforms || []) {
    const primary = ReleasePlanning.getStorefrontsForPlatform(platform, week + 1, company)[0];
    if (primary) storefronts.add(primary.id);
  }
  return {
    storefronts: [...storefronts],
    regions: ["worldwide"],
    releaseMode: "now",
    scheduledWeek: 0,
    weeksUntilRelease: 0,
    configuredWeek: week,
  };
};

ReleasePlanning.validateReleasePlan = function (game, plan, company = GameManager.company) {
  if (!plan) return ["No release plan".localize()];
  const errors = [];
  const selectedIds = plan.storefronts || [];
  if (!selectedIds.length) errors.push("Select at least one storefront".localize());
  if (!plan.regions?.some(ReleasePlanning.getRegionById)) errors.push("Select at least one region".localize());
  const launchWeek = ReleasePlanning.getLaunchWeek(company, plan);
  if (plan.releaseMode === "scheduled" &&
    (!Number.isInteger(launchWeek) || launchWeek <= Math.floor(company?.currentWeek ?? 0) ||
      launchWeek > Math.floor(company?.currentWeek ?? 0) + 24)) {
    errors.push("Select a valid release week".localize());
  }
  const available = ReleasePlanning.getStorefrontsForGame(game, launchWeek, company);
  if (selectedIds.some((id) => !available.some((store) => store.id === id))) {
    errors.push("Some storefronts are unavailable on the selected release date.".localize());
  }
  for (const platform of game?.platforms || []) {
    const stores = ReleasePlanning.getStorefrontsForPlatform(platform, launchWeek, company);
    if (!stores.some((store) => selectedIds.includes(store.id))) {
      errors.push("Select a storefront for {0}".localize().format(platform.name));
    }
  }
  return errors;
};

ReleasePlanning.ensureReleasePlan = function (game, company) {
  if (!game.releasePlan) game.releasePlan = ReleasePlanning.getDefaultReleasePlan(game, company);
  return game.releasePlan;
};

ReleasePlanning.calculateReleaseFactor = function (game, company, {
  plan = ReleasePlanning.ensureReleasePlan(game, company),
  preview = false,
  platformWeights,
} = {}) {
  const launchWeek = preview ? ReleasePlanning.getLaunchWeek(company, plan)
    : game.releaseWeek || ReleasePlanning.getLaunchWeek(company, plan);
  const selectedIds = plan.storefronts || [];
  let totalReach = 0;
  let totalWeight = 0;
  for (let i = 0; i < game.platforms.length; i++) {
    const platform = game.platforms[i];
    let reach = platformReach(platform, selectedIds, launchWeek, company);
    // Bản lưu cũ có thể đã mua kênh số trước thời điểm mở bán.
    if (!preview && reach === 0) {
      const primary = ReleasePlanning.getStorefrontsForPlatform(platform, launchWeek, company)[0];
      if (primary) reach = platformReach(platform, [primary.id], launchWeek, company);
    }
    const weight = platformWeights ? Math.max(0, platformWeights[i]) : 1;
    totalReach += reach * weight;
    totalWeight += weight;
  }
  const storefrontReach = totalWeight > 0 ? totalReach / totalWeight : 0;
  const regionReach = ReleasePlanning.calculateRegionReach(plan.regions);
  const weeks = plan.weeksUntilRelease || Math.max(0, plan.scheduledWeek - (plan.configuredWeek ?? Math.floor(company?.currentWeek ?? 0)));
  const timingFactor = ReleasePlanning.calculateTimingFactor(game, company, plan.releaseMode, launchWeek, weeks);
  return Math.roundToDecimals(storefrontReach * regionReach * timingFactor, 3);
};

publishRuntime({
  get ReleasePlanning() { return ReleasePlanning; },
  set ReleasePlanning(value) { ReleasePlanning = value; },
});

export { ReleasePlanning };
