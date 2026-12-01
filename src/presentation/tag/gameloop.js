import { tagMod } from "./state.js";

export function installGameLoop() {
  let cachedCompany = null;

  function ensureCompanyCache() {
    if (cachedCompany != null && GameManager.company == cachedCompany) {
      return;
    }
    if (GameManager.company == null) {
      return;
    }
    cachedCompany = GameManager.company;
  }

  function getRevenueDataStore() {
    const data = TechTycoon.getDataStore("TAGMod").data;
    if (data.revenue === undefined) {
      data.revenue = [];
    }
    return data;
  }

  // Ghi một điểm doanh thu/chi phí cho tuần hiện tại, thay bản ghi cũ cùng type/id nếu có.
  function recordRevenueStat(type, id, value) {
    ensureCompanyCache();
    const dataStore = getRevenueDataStore();
    const existing = dataStore.revenue.find((entry) => {
      return (
        tagMod.dateToInt(entry.date) == tagMod.dateToInt(cachedCompany.getCurrentDate()) &&
        entry.type == type &&
        entry.id == id
      );
    });

    if (existing != null) {
      dataStore.revenue.remove(existing);
    }

    dataStore.revenue.push({
      date: cachedCompany.getCurrentDate(),
      type: type,
      id: id,
      value: value,
    });
  }

  function queryStat(types, options) {
    ensureCompanyCache();
    if (cachedCompany == null) {
      return [];
    }

    const dataStore = getRevenueDataStore();
    if (typeof types == "string") {
      types = [types];
    }
    if (options == null) {
      options = {};
    }

    let periodSize = 1;
    let startIndex = null;
    let endIndex = null;

    if (options.granularity != null) {
      if (options.granularity == "monthly") {
        periodSize = 4;
      } else if (options.granularity == "yearly") {
        periodSize = 48;
      }
    }

    if (options.start != null) {
      startIndex = tagMod.dateToInt(options.start);
      startIndex = Math.floor(startIndex / periodSize) * periodSize;
    }

    if (options.end != null) {
      endIndex = tagMod.dateToInt(options.end);
      endIndex = Math.floor(endIndex / periodSize) * periodSize + periodSize - 1;
    }

    const results = [];
    for (let typeIndex = 0; typeIndex < types.length; typeIndex++) {
      let statType = types[typeIndex];
      let bucket = { lastDate: -1, count: 0, value: 0, total: 0 };

      for (let entryIndex = 0; entryIndex < dataStore.revenue.length; entryIndex++) {
        let entry = dataStore.revenue[entryIndex];
        let dateIndex = tagMod.dateToInt(entry.date);

        if (entry.type != statType) {
          continue;
        }
        if (options.id != null && entry.id != options.id) {
          continue;
        }
        if (startIndex != null && dateIndex < startIndex) {
          continue;
        }
        if (endIndex != null && dateIndex > endIndex) {
          continue;
        }

        if (
          bucket.lastDate != -1 &&
          Math.floor(dateIndex / periodSize) != Math.floor(bucket.lastDate / periodSize)
        ) {
          pushAggregatedStat(results, bucket, options);
          bucket = { lastDate: -1, count: 0, value: 0, total: 0 };
        }

        bucket.lastDate = dateIndex;
        bucket.value += entry.value;
        bucket.count++;
      }

      if (bucket.lastDate != -1) {
        pushAggregatedStat(results, bucket, options);
      }
    }

    return results;
  }

  function pushAggregatedStat(results, bucket, options) {
    if (options.aggregation == "average") {
      results.push({
        date: tagMod.intToDate(bucket.lastDate),
        value: bucket.value / bucket.count,
      });
    } else {
      results.push({
        date: tagMod.intToDate(bucket.lastDate),
        value: bucket.value,
      });
    }
  }

  function queryStatPrevMonth(types, options) {
    ensureCompanyCache();
    if (cachedCompany == null) {
      return 0;
    }

    if (options == null) {
      options = {};
    }

    const prevMonthDate = tagMod.intToDate(tagMod.dateToInt(cachedCompany.getCurrentDate()) - 4);
    options.start = prevMonthDate;
    options.end = prevMonthDate;
    options.granularity = "monthly";

    const rows = queryStat(types, options);
    return rows.length > 0 ? rows[0].value : 0;
  }

  function queryStatMonth(types, options) {
    ensureCompanyCache();
    if (cachedCompany == null) {
      return 0;
    }

    if (options == null) {
      options = {};
    }

    const currentDate = cachedCompany.getCurrentDate();
    options.start = currentDate;
    options.end = currentDate;
    options.granularity = "monthly";

    const rows = queryStat(types, options);
    return rows.length > 0 ? rows[0].value : 0;
  }

  function recordWeeklySales() {
    for (let gameIndex = 0; gameIndex < cachedCompany.gameLog.length; gameIndex++) {
      let game = cachedCompany.gameLog[gameIndex];
      if (game.isOnSale() && game.salesCashLog.length > 0) {
        recordRevenueStat("game.sales", game.id, game.salesCashLog.last());
      }
    }

    for (
      let platformIndex = 0;
      platformIndex < cachedCompany.licencedPlatforms.length;
      platformIndex++
    ) {
      let platform = cachedCompany.licencedPlatforms[platformIndex];
      if (platform.isCustom && !platform.soldOut && platform.salesCashLog.length > 0) {
        recordRevenueStat("console.sales", platform.id, platform.salesCashLog.last());
      }
    }
  }

  function recordMonthlySummary() {
    let totalSalary = 0;
    for (let staffIndex = 0; staffIndex < cachedCompany.staff.length; staffIndex++) {
      totalSalary += cachedCompany.staff[staffIndex].salary;
    }
    recordRevenueStat("staff.salary", null, totalSalary);

    const rndBudget =
      cachedCompany.flags.rndBudget != null
        ? cachedCompany.flags.rndBudget * GameManager.MAX_RND_COST
        : 0;
    recordRevenueStat("rnd.budget", null, rndBudget);

    const hwBudget =
      cachedCompany.flags.hwBudget != null ? cachedCompany.flags.hwBudget * GameManager.MAX_HW_COST : 0;
    recordRevenueStat("hardware.budget", null, hwBudget);

    cachedCompany.tmMonthlyRevenue =
      queryStatPrevMonth(["game.sales"]) + queryStatPrevMonth(["console.sales"]);
    cachedCompany.tmMonthlyCost =
      General.getMonthlyCosts(cachedCompany) +
      queryStatMonth(["rnd.budget"]) +
      queryStatMonth(["hardware.budget"]);

    recordRevenueStat("revenue", null, cachedCompany.tmMonthlyRevenue);
    recordRevenueStat("cost", null, cachedCompany.tmMonthlyCost);
  }

  TechTycoon.on(TechTycoon.eventKeys.saves.loading, ensureCompanyCache);

  TechTycoon.on(TechTycoon.eventKeys.gameplay.weekProceeded, function () {
    ensureCompanyCache();
    if (cachedCompany == null) {
      return;
    }
    recordWeeklySales();
    if (cachedCompany.getCurrentDate().week == 1) {
      recordMonthlySummary();
    }
  });

  tagMod.queryStat = queryStat;
  tagMod.queryStatPrevMonth = queryStatPrevMonth;
  tagMod.queryStatMonth = queryStatMonth;
}
