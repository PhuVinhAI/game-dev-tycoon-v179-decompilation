import { MOD_DIR, tagMod } from "./state.js";

export function installInfoStats() {
  let activeSeries = null;
  let chartGranularity = "weekly";
  let chartTheme = null;

  $("#resources").append(buildInfoStatsTemplate());

  tagMod.showInfoStatsChartOptions = function () {
    $("#tagInfoStatsWindow").find(".tagChartOptionsSlide").slideToggle(200);
  };

  tagMod.makeInfoChartWeekly = function () {
    selectChartGranularity(0, "weekly");
  };

  tagMod.makeInfoChartMonthly = function () {
    selectChartGranularity(1, "monthly");
  };

  tagMod.makeInfoChartAnnually = function () {
    selectChartGranularity(2, "yearly");
  };

  tagMod.infStMoneyTab = function () {
    selectSeriesTab(".tagInfStMoneyTab", ["revenue", "cost"]);
  };

  tagMod.infStGamesTab = function () {
    selectSeriesTab(".tagInfStGamesTab", ["game.sales"]);
  };

  tagMod.infStConsoleTab = function () {
    selectSeriesTab(".tagInfStConsoleTab", ["console.sales"]);
  };

  tagMod.infStPayrollTab = function () {
    selectSeriesTab(".tagInfStPayrollTab", ["staff.salary"]);
  };

  tagMod.showInfoStats = function () {
    const windowTemplate = $("#tagInfoStatsWindowTemplate").clone();
    const modalOptions = {
      close: true,
      disableCheckForNotifications: true,
      onOpen: function () {
        UI.closeContextMenu();
        windowTemplate.attr("id", "tagInfoStatsWindow");
        resetChartOptions();
        tagMod.infStMoneyTab();
      },
      onClose: function () {
        GameManager.resume(true);
      },
    };

    UI.showModalContent(windowTemplate, modalOptions);
  };

  function buildInfoStatsTemplate() {
    return (
      '<div id="tagInfoStatsWindowTemplate" class="tagInfoStatsWindow">' +
      '<div class="tagInfStHeader"><img class="tagInfStIcon" src="' +
      MOD_DIR +
      'Img/SVG/tag-infoStatsIcon.svg"></img>{0}</div>' +
      "<hr>" +
      '<div class="tagInfStNav">' +
      '<div class="tagInfStMoneyTab tagInfStTab" onclick="tagMod.infStMoneyTab();">{1}</div>' +
      '<div class="tagInfStPayrollTab tagInfStTab" onclick="tagMod.infStPayrollTab();">{2}</div>' +
      '<div class="tagInfStGamesTab tagInfStTab" onclick="tagMod.infStGamesTab();">{3}</div>' +
      '<div class="tagInfStConsoleTab tagInfStTab" onclick="tagMod.infStConsoleTab();">{4}</div>' +
      "</div>" +
      "<hr>" +
      '<div class="tagInfStStatContainer">' +
      '<div class="tagInfStChartContainer"></div>' +
      '<div class="tagInfStChartOptsIcon icon-reorder" onclick="tagMod.showInfoStatsChartOptions();"></div>' +
      '<div class="tagChartOptionsSlide">' +
      '<div class="tagInfStSlideOpt" onclick="tagMod.makeInfoChartWeekly();">{5}</div>' +
      "<hr>" +
      '<div class="tagInfStSlideOpt" onclick="tagMod.makeInfoChartMonthly();">{6}</div>' +
      "<hr>" +
      '<div class="tagInfStSlideOpt" onclick="tagMod.makeInfoChartAnnually();">{7}</div>' +
      "</div>" +
      '<div class="tagVR"></div>' +
      "</div>" +
      "</div>"
    ).format(
      "Info & Stats".localize(),
      "Money".localize(),
      "Payroll".localize(),
      "Games".localize(),
      "Console".localize(),
      "Weekly".localize(),
      "Monthly".localize(),
      "Annually".localize()
    );
  }

  function resetChartOptions() {
    const infoStatsWindow = $("#tagInfoStatsWindow");
    infoStatsWindow.find(".tagChartOptionsSlide").hide();
    infoStatsWindow.find(".tagInfStSlideOpt").removeClass("tagBoldFont");
    infoStatsWindow.find(".tagInfStSlideOpt").eq(0).addClass("tagBoldFont");
  }

  function selectChartGranularity(optionIndex, granularity) {
    const infoStatsWindow = $("#tagInfoStatsWindow");
    infoStatsWindow.find(".tagChartOptionsSlide").hide();
    infoStatsWindow.find(".tagInfStSlideOpt").removeClass("tagBoldFont");
    infoStatsWindow.find(".tagInfStSlideOpt").eq(optionIndex).addClass("tagBoldFont");
    chartGranularity = granularity;
    renderChart();
  }

  function selectSeriesTab(tabSelector, seriesKeys) {
    const selectedTab = $("#tagInfoStatsWindow").find(tabSelector);
    selectedTab.siblings(".tagInfStTab").removeClass("tagInfStTabSelected");
    selectedTab.addClass("tagInfStTabSelected");
    activeSeries = seriesKeys;
    renderChart();
  }

  function renderChart() {
    const chartContainer = $("#tagInfoStatsWindow").find(".tagInfStChartContainer");
    chartContainer.empty();
    chartContainer.html(
      '<canvas class="tagInfStChart"></canvas>' +
        '<div class="tm-info-stats-no-data" style="display: none">{0}</div>'.format(
          "No Data".localize()
        )
    );

    const canvasContext = chartContainer.find(".tagInfStChart").get(0).getContext("2d");
    const chartOptions = buildChartOptions();
    ensureChartTheme(canvasContext);

    const chartData = buildChartData();
    if (chartData.labels.length > 0) {
      new Chart(canvasContext).Line(chartData, chartOptions);
    } else {
      chartContainer.find(".tm-info-stats-no-data").show();
    }
  }

  function buildChartOptions() {
    return {
      scaleLineColor: "rgba(20,20,20,.7)",
      scaleLabel: function (label) {
        return UI.getShortNumberString(label.value);
      },
      tooltipTemplate: "<%=UI.getShortNumberString(value)%>",
      multiTooltipTemplate: "<%=UI.getShortNumberString(value)%>",
      scaleLineWidth: 1,
      scaleShowGridLines: false,
      scaleFontFamily: "'Roboto', sans-serif",
      scaleFontSize: 12,
      scaleFontStyle: "normal",
      scaleFontColor: TechTycoon.getDataStore("TAGMod").settings["dark-mode"] ? "#c1cedf" : "#666",
      pointDotRadius: 4,
      datasetStrokeWidth: 2,
      bezierCurve: false,
    };
  }

  function ensureChartTheme(canvasContext) {
    if (chartTheme != null) return;

    chartTheme = [];
    chartTheme.push(
      createSeriesTheme(canvasContext, "rgba(57, 181, 74, 0.5)", "rgba(250,250,250,0)", "#39b54a")
    );
    chartTheme.push(
      createSeriesTheme(canvasContext, "rgba(224, 47, 37, 0.5)", "rgba(250,250,250,0)", "#e02f25")
    );
  }

  function createSeriesTheme(canvasContext, startColor, endColor, lineColor) {
    const gradient = canvasContext.createLinearGradient(0, 0, 0, 350);
    gradient.addColorStop(0, startColor);
    gradient.addColorStop(1, endColor);
    return {
      strokeColor: lineColor,
      pointColor: lineColor,
      gradient: gradient,
    };
  }

  function buildChartData() {
    const startDate = tagMod.intToDate(GameManager.company.currentWeek - getChartRangeInWeeks());
    const chartLabels = [];
    const datasets = [];

    for (let seriesIndex = 0; seriesIndex < activeSeries.length; seriesIndex++) {
      let seriesData = tagMod.queryStat(activeSeries[seriesIndex], {
        granularity: chartGranularity,
        start: startDate,
      });
      let values = [];

      for (let dataIndex = 0; dataIndex < seriesData.length; dataIndex++) {
        values.push(seriesData[dataIndex].value);
        if (seriesIndex == 0) {
          chartLabels.push(tagMod.dateToString(seriesData[dataIndex].date, chartGranularity));
        }
      }

      datasets.push({
        fillColor: chartTheme[seriesIndex].gradient,
        strokeColor: chartTheme[seriesIndex].strokeColor,
        pointColor: chartTheme[seriesIndex].pointColor,
        pointStrokeColor: "#fff",
        data: values,
      });
    }

    return {
      labels: chartLabels,
      datasets: datasets,
    };
  }

  function getChartRangeInWeeks() {
    const weeks = 24;
    switch (chartGranularity) {
      case "monthly":
        return weeks * 4;
      case "yearly":
        return weeks * 24;
      default:
        return weeks;
    }
  }
}
