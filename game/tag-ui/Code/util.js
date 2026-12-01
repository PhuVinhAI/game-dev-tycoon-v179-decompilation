function tmCommas(value) {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function tmPrettyCash(value) {
  const isNegative = value < 0;
  return (isNegative ? "-" : "") + "$" + tmCommas(Math.abs(value));
}

function tmPrettyCashHtml(value, invertColors) {
  let isNegative = value < 0;
  if (invertColors) {
    isNegative = !isNegative;
  }
  return (isNegative ? '<span class="red">' : '<span class="green">') + tmPrettyCash(value) + "</span>";
}

function tmPrettyDelta(value) {
  if (value == 0) {
    return "0";
  }
  return (value < 0 ? "-" : "+") + tmCommas(Math.abs(value));
}

function tmPrettyDeltaHtml(value, invertColors) {
  if (value == 0) {
    return "<span>0</span>";
  }
  let isNegative = value < 0;
  if (invertColors) {
    isNegative = !isNegative;
  }
  return (
    (isNegative ? '<span class="red">' : '<span class="green">') + tmPrettyDelta(value) + "</span>"
  );
}

function htmlSmallDec(value, decimals) {
  const text = Math.roundToDecimals(value, decimals).toString();
  const dotIndex = text.indexOf(".");
  if (dotIndex != -1) {
    return (
      '<span class="tm-dec-big">' +
      text.substr(0, dotIndex + 1) +
      '</span><span class="tm-dec-small">' +
      text.substr(dotIndex + 1) +
      "</span>"
    );
  }
  return text;
}

function applyReviewCircle(
  container,
  score,
  skipAnimation,
  gradientColors,
  maxScore,
  updateOnProgress
) {
  if (skipAnimation == null) {
    skipAnimation = false;
  }
  if (gradientColors == null) {
    gradientColors = ["#ed1c24", "#f7941d"];
  }
  if (maxScore == null) {
    maxScore = 10;
  }

  let decimals = 2;
  if (maxScore == 100) {
    decimals = 0;
  }

  let displayText = null;
  let useFancyCircle = false;
  if (score == null) {
    skipAnimation = true;
    score = 0;
    displayText = "?";
  }

  if (maxScore < score) {
    displayText = htmlSmallDec(score, decimals);
    score = 10;
    useFancyCircle = true;
  }

  const outerSize = container.find(".tagReviewCircleOuter").width();
  const scoreElement = container.find(".tagReviewRatingNum");

  function showFancyCircle() {
    if (!useFancyCircle) {
      return;
    }
    gradientColors = ["#d81b60", "#ab47bc", "#536dfe", "#00e5ff", "#00e676"];
    container.find(".tagReviewRating").append('<div class="tm-review-fancy"></div>');
    container.find(".tm-review-fancy").circleProgress({
      value: score / maxScore,
      animation: false,
      size: outerSize * 0.8,
      thickness: outerSize * 0.12,
      startAngle: Math.PI / 2,
      emptyFill: "rgba(0,0,0,0)",
      fill: { gradient: gradientColors, gradientAngle: Math.PI / 4 },
    });
    if (skipAnimation) {
      container.find(".tm-review-fancy").css("-webkit-transition", "none");
    }
    setTimeout(function () {
      container.find(".tm-review-fancy").css("-webkit-transform", "scale(1.02)");
    }, 0);
  }

  scoreElement.css("font-size", outerSize * 0.018 + "rem");
  if (skipAnimation || updateOnProgress) {
    scoreElement.html(displayText != null ? displayText : htmlSmallDec(score, decimals));
  }

  const progressWidget = container
    .find(".tagReviewRating")
    .circleProgress({
      value: score / maxScore,
      animation: true,
      size: outerSize * 0.8,
      thickness: outerSize * 0.12,
      startAngle: Math.PI / 2,
      animation: skipAnimation ? null : { duration: 800 },
      emptyFill: "rgba(0,0,0,0)",
      fill: { gradient: gradientColors, gradientAngle: Math.PI / 4 },
    })
    .on("circle-animation-progress", function (event, animation, progress) {
      if (!updateOnProgress) {
        scoreElement.html(htmlSmallDec(progress * maxScore, decimals));
      }
    })
    .on("circle-animation-end", function () {
      showFancyCircle();
    });

  if (skipAnimation) {
    showFancyCircle();
  }

  return progressWidget;
}

function generateReviewCircle(container, size, score, skipAnimation, gradientColors, maxScore) {
  container
    .empty()
    .append(
      '<div class="tagReviewCircleOuter" style="width:' +
        size +
        "px;height:" +
        size +
        'px;"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div> </div> </div>'
    );
  return applyReviewCircle(container, score, skipAnimation, gradientColors, maxScore);
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

tagMod.dateToInt = function (date) {
  return 12 * (date.year - 1) * 4 + 4 * (date.month - 1) + date.week - 1;
};

tagMod.intToDate = function (dateIndex) {
  return {
    year: Math.floor(dateIndex / 48) + 1,
    month: Math.floor((dateIndex % 48) / 4) + 1,
    week: (dateIndex % 4) + 1,
  };
};

tagMod.dateToString = function (date, granularity) {
  if (typeof date == "number") {
    date = tagMod.intToDate(date);
  }
  if (granularity == null) {
    granularity = "weekly";
  }

  switch (granularity) {
    case "yearly":
      return "Y{0}".localize("date display").format(date.year);
    case "monthly":
      return "Y{0} M{1}".localize("date display").format(date.year, date.month);
    default:
      return "Y{0} M{1} W{2}".localize("date display").format(date.year, date.month, date.week);
  }
};

tagMod.toPercent = function (value) {
  return Math.round(100 * value) + "%";
};

// Bọc hàm gốc: chạy beforeCallback, gọi hàm cũ, rồi afterCallback.
tagMod.patch = function (target, methodName, beforeCallback, afterCallback) {
  if (afterCallback == null) {
    afterCallback = beforeCallback;
    beforeCallback = null;
  }

  const originalMethod = target[methodName];
  target[methodName] = function () {
    if (beforeCallback != null) {
      beforeCallback.apply(target, arguments);
    }
    const result = originalMethod.apply(target, arguments);
    if (afterCallback != null) {
      afterCallback.apply(target, arguments);
    }
    return result;
  };
};

tagMod.convertSelectItemContent = function (contentElement) {
  let labelText = contentElement.text().trim();
  const creditsLabel = "cr.".localize("cr. short for credits");
  const researchLabel = "RP".localize("RP short for research points");
  const thousandLabel = "{0}K".localize().format("");
  const millionLabel = "{0}M".localize().format("");
  const costPattern = new RegExp(
    "^([^\\(]+)\\((([0-9]+) ?" +
      escapeRegExp(researchLabel) +
      ",? ?)? ?(([0-9]+(" +
      escapeRegExp(thousandLabel) +
      "|" +
      escapeRegExp(millionLabel) +
      ")?) ?(" +
      escapeRegExp(creditsLabel) +
      ")?)?\\)$",
    "i"
  );

  const reqIndex = labelText.indexOf("Req.");
  let designReq = null;
  let techReq = null;

  if (reqIndex != -1) {
    const reqStart = reqIndex - 1;
    const reqEnd =
      labelText.charAt(reqIndex - 1) == "[" ? labelText.indexOf("]") : labelText.indexOf(")");
    const reqText = labelText.substr(reqStart, reqEnd - reqStart + 1);
    labelText = labelText.substr(0, reqStart - 1) + labelText.substr(reqEnd + 1);

    const reqPattern = /(([DT]).?)?([0-9]+)(.?([DT]))?/gi;
    let match = null;
    while ((match = reqPattern.exec(reqText)) != null) {
      let prefix = match[2];
      let value = parseInt(match[3], 10);
      let suffix = match[5];
      let statType = prefix || suffix;
      if (statType != null) {
        if (statType.toUpperCase() == "D") {
          designReq = value;
        } else {
          techReq = value;
        }
      }
    }
  }

  const costMatch = costPattern.exec(labelText);
  if (costMatch == null) {
    return;
  }

  let featureName = costMatch[1];
  if (featureName != null) {
    featureName = featureName.trim();
  }

  const researchCost = costMatch[3];
  const cashCost = costMatch[5];
  const iconClass = tagMod.getIconClassFromCategory(featureName);

  if (iconClass != null) {
    contentElement.closest(".selectableGameFeatureItem").addClass(iconClass + " tm-icon-bordered");
  }

  contentElement.html(
    '<div class="tm-select-content"><div class="tm-select-content-label">' +
      featureName +
      '</div><div class="tm-select-content-req"></div><div class="tm-select-content-cost"></div></div>'
  );

  const reqElement = contentElement.find(".tm-select-content-req");
  const costElement = contentElement.find(".tm-select-content-cost");

  if (researchCost != null) {
    costElement.append('<div class="tm-rp">' + researchCost + "</div>");
  }
  if (cashCost != null) {
    costElement.append('<div class="tm-cr">' + cashCost + "</div>");
  }

  if (designReq != null && techReq != null) {
    reqElement.append(
      "[Req. {0} / {1}]"
        .localize()
        .format(
          '<span class="tm-d">' + designReq + "</span>",
          '<span class="tm-t">' + techReq + "</span>"
        )
    );
  } else if (designReq != null) {
    reqElement.append("[Req. {0}]".localize().format('<span class="tm-d">' + designReq + "</span>"));
  } else if (techReq != null) {
    reqElement.append("[Req. {0}]".localize().format('<span class="tm-t">' + techReq + "</span>"));
  } else {
    reqElement.remove();
  }
};

tagMod.convertSelectItem = function (itemElement) {
  itemElement.find(".selectionPip").remove();
  itemElement.find("div").each(function () {
    const row = $(this);
    if (row.text().indexOf("Effect: ".localize()) == 0) {
      row.remove();
    }
  });
  tagMod.convertSelectItemContent(itemElement.find(".featureContent"));
};

tagMod.convertSelectList = function (listElement, options) {
  if (options == null) {
    options = {};
  }

  listElement.find(".selectableGameFeatureItem").each(function () {
    tagMod.convertSelectItem($(this));
  });

  listElement.find(".featureSelectionCategoryHeading").each(function () {
    const heading = $(this);
    heading.addClass(tagMod.getIconClassFromCategory(heading.text().trim()));
  });

  if (!options.tabs) {
    return;
  }

  const tabsRoot = $(
    '<div class="tm-tabs"><ul class="tm-tabs-titles"></ul><div class="tm-tabs-content"></div></div>'
  );
  const tabTitles = tabsRoot.find(".tm-tabs-titles");
  const tabPanels = tabsRoot.find(".tm-tabs-content");
  let activePanel = null;

  listElement.find(".featureSelectionCategoryHeading, .selectableGameFeatureItem").each(function () {
    const element = $(this);
    if (element.hasClass("featureSelectionCategoryHeading")) {
      const categoryLabel = element.text().trim();

      function addTabPanel(label) {
        const panelId = "tm-tab-" + GameManager.getGUID();
        tabTitles.append('<li><a href="#' + panelId + '">' + label + "</a></li>");
        tabPanels.append(
          '<div id="' + panelId + '" data-label="' + label + '" class="tm-tabs-content-item"></div>'
        );
        activePanel = tabPanels.find("#" + panelId);
      }

      if (options.tabMerge != null && options.tabMerge[categoryLabel] != null) {
        if (
          tabPanels.find(".tm-tabs-content-item[data-label='" + options.tabMerge[categoryLabel] + "']")
            .length == 0
        ) {
          addTabPanel(options.tabMerge[categoryLabel]);
        }
        activePanel.append(element);
      } else {
        addTabPanel(categoryLabel);
        element.remove();
      }
    } else if (activePanel != null) {
      activePanel.append(element);
    }
  });

  listElement.append(tabsRoot);
  tabsRoot.tabs();
};

tagMod.getHint = function (value) {
  if (value >= 1) {
    return "+++";
  }
  if (value >= 0.5) {
    return "++";
  }
  return "+";
};

tagMod.getFriendlyStat = function (value) {
  return Math.floor(500 * value).toString();
};

tagMod.getFriendlyEfficiency = function (value) {
  return Math.floor(100 * value).toString();
};

tagMod.setupListDisplay = function (listContainer, detailContainer, items, renderDetail, filterItem) {
  listContainer.empty();

  let isFirstItem = true;
  for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
    let item = items[itemIndex];
    let listButton = null;
    if (filterItem != null) {
      listButton = filterItem(item, itemIndex);
      if (listButton === false) {
        continue;
      }
    }

    if (listButton === null || listButton === true) {
      listButton = $(
        '<div class="btn-tm-action btn-tm-action-light btn-tm-list-select' +
          (isFirstItem ? " selected" : "") +
          '">' +
          item.name +
          "</div>"
      );
    }

    (function (selectedItem) {
      listButton.click(function (event) {
        const button = $(event.currentTarget);
        listContainer.find(".btn-tm-list-select").removeClass("selected");
        button.addClass("selected");
        showSelectedItem(selectedItem);
      });
    })(item);

    listContainer.append(listButton);
    isFirstItem = false;
  }

  function showSelectedItem(selectedItem) {
    detailContainer.empty().append(renderDetail(selectedItem, items.indexOf(selectedItem)));
  }

  if (items.length > 0) {
    showSelectedItem(items[0]);
  }
};

tagMod.setupSingleContainerListDisplay = function (container, items, renderDetail, filterItem) {
  container
    .empty()
    .append(
      '<div class="tm-list-select"><div class="tm-list-select-left"></div>' +
        '<div class="tm-list-select-right"><div class="tm-list-select-list"></div></div></div>'
    );
  tagMod.setupListDisplay(
    container.find(".tm-list-select-list"),
    container.find(".tm-list-select-left"),
    items,
    renderDetail,
    filterItem
  );
};

tagMod.getGameTopicGenreString = function (game) {
  if (game.secondGenre) {
    return game.topic.name + "/" + game.genre.name + "-" + game.secondGenre.name;
  }
  return game.topic.name + "/" + game.genre.name;
};

tagMod.getAverageGameScore = function (game) {
  return game.reviews.average(function (review) {
    return review.score;
  });
};

tagMod.moveModal = function (element, offsetX, offsetY) {
  const modal = element.closest(".simplemodal-container");
  modal.css("left", parseFloat(modal.css("left")) + offsetX + "px");
  modal.css("top", parseFloat(modal.css("top")) + offsetY + "px");
};

tagMod.getConsoleGenerationString = function (consolePlatform) {
  switch (consolePlatform.version) {
    case 1:
      return "1st Generation".localize();
    case 2:
      return "2nd Generation".localize();
    case 3:
      return "3rd Generation".localize();
    default:
      return "{0}th Generation".localize().format(consolePlatform.version);
  }
};

tagMod.getConsoleCost = function (consolePlatform) {
  const modData = TechTycoon.getDataStore("TAGMod").data;

  function easeInOutCubic(t, start, change, duration) {
    const scaled = t / duration;
    const squared = scaled * scaled;
    const cubed = squared * scaled;
    return (
      start + change * (-0.5 * cubed * scaled + 3 * squared * squared + -3.5 * cubed + 2 * squared)
    );
  }

  const minQuality = 1;
  const maxQuality = 20;
  const qualityFactor = consolePlatform.qF;
  let qualityRatio = minQuality + (maxQuality - minQuality) * easeInOutCubic(qualityFactor, 0, 1, 1);
  qualityRatio = Math.floor(qualityRatio);

  let baseCost = 1e7 + qualityRatio * 1e6;
  if (modData.consoles != null && modData.consoles[consolePlatform.id] != null) {
    baseCost += modData.consoles[consolePlatform.id].featureCost;
  }

  return baseCost;
};

tagMod.staffAvailableToWork = function (staffMember) {
  return (
    staffMember.state != CharacterState.Researching &&
    staffMember.state != CharacterState.Training &&
    staffMember.state != CharacterState.Vacation
  );
};

tagMod.getIconClassFromCategory = function (categoryName) {
  let iconName = null;
  switch (categoryName) {
    case "Engine".localize():
      iconName = "engine";
      break;
    case "Gameplay".localize():
      iconName = "gameplay";
      break;
    case "Story/Quests".localize():
      iconName = "story";
      break;
    case "Dialogues".localize():
      iconName = "dialogues";
      break;
    case "Level Design".localize():
      iconName = "leveldesign";
      break;
    case "A.I.".localize():
    case "Artificial Intelligence".localize():
      iconName = "ai";
      break;
    case "World Design".localize():
      iconName = "worlddesign";
      break;
    case "Graphic".localize():
      iconName = "graphics";
      break;
    case "Sound".localize():
      iconName = "sound";
      break;
  }

  if (iconName != null) {
    return "tm-icon tm-icon-" + iconName;
  }
  return null;
};
