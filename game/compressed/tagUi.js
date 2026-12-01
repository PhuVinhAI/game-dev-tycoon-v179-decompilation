/* Đích runtime: desktop (chrome158) */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // src/runtime/compatibility.js
  var runtimeGlobals = typeof globalThis === "undefined" ? window : globalThis;
  function publishRuntime(bindings, target = runtimeGlobals) {
    Object.defineProperties(target, Object.getOwnPropertyDescriptors(bindings));
  }
  __name(publishRuntime, "publishRuntime");

  // src/presentation/tag/state.js
  var tagMod = {};
  var MOD_DIR = "./tag-ui/";

  // src/presentation/tag/localization.js
  function loadTranslations() {
    return new Promise(function(resolve, reject) {
      $.ajax({
        url: MOD_DIR + "translations/tagmod-translations.json",
        dataType: "json",
        success: /* @__PURE__ */ __name(function(packs) {
          try {
            mergeTranslationPacks(packs);
            resolve();
          } catch (error) {
            reject(error);
          }
        }, "success"),
        error: /* @__PURE__ */ __name(function() {
          reject(new Error("tagmod-translations.json"));
        }, "error")
      });
    });
  }
  __name(loadTranslations, "loadTranslations");
  function mergeTranslationPacks(translationPacks) {
    for (let languageId in translationPacks) {
      if (null == Languages[languageId]) {
        console.error("Language '" + languageId + "' does not exist in the core Languages object.");
        continue;
      }
      mergeLanguagePack(languageId, translationPacks[languageId].values);
      if (languageId == GameManager.getPreferredLanguage()) {
        Localization.invalidateLanguage(languageId);
      }
    }
  }
  __name(mergeTranslationPacks, "mergeTranslationPacks");
  function mergeLanguagePack(languageId, entries) {
    const targetValues = Languages[languageId].values;
    for (let entryIndex = 0; entryIndex < entries.length; entryIndex++) {
      let incomingEntry = entries[entryIndex];
      let existingEntry = targetValues.first(function(existingEntry2) {
        return existingEntry2.value == incomingEntry.value && existingEntry2.comment == incomingEntry.comment;
      });
      if (existingEntry) existingEntry.translation = incomingEntry.translation;
      else targetValues.push(incomingEntry);
    }
  }
  __name(mergeLanguagePack, "mergeLanguagePack");

  // src/presentation/tag/util.js
  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  __name(escapeRegExp, "escapeRegExp");
  function installUtilities() {
    tagMod.dateToInt = function(date) {
      return 12 * (date.year - 1) * 4 + 4 * (date.month - 1) + date.week - 1;
    };
    tagMod.intToDate = function(dateIndex) {
      return {
        year: Math.floor(dateIndex / 48) + 1,
        month: Math.floor(dateIndex % 48 / 4) + 1,
        week: dateIndex % 4 + 1
      };
    };
    tagMod.dateToString = function(date, granularity) {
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
    tagMod.toPercent = function(value) {
      return Math.round(100 * value) + "%";
    };
    tagMod.patch = function(target, methodName, beforeCallback, afterCallback) {
      if (afterCallback == null) {
        afterCallback = beforeCallback;
        beforeCallback = null;
      }
      const originalMethod = target[methodName];
      target[methodName] = function() {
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
    tagMod.convertSelectItemContent = function(contentElement) {
      let labelText = contentElement.text().trim();
      const creditsLabel = "cr.".localize("cr. short for credits");
      const researchLabel = "RP".localize("RP short for research points");
      const thousandLabel = "{0}K".localize().format("");
      const millionLabel = "{0}M".localize().format("");
      const costPattern = new RegExp(
        "^([^\\(]+)\\((([0-9]+) ?" + escapeRegExp(researchLabel) + ",? ?)? ?(([0-9]+(" + escapeRegExp(thousandLabel) + "|" + escapeRegExp(millionLabel) + ")?) ?(" + escapeRegExp(creditsLabel) + ")?)?\\)$",
        "i"
      );
      const reqIndex = labelText.indexOf("Req.");
      let designReq = null;
      let techReq = null;
      if (reqIndex != -1) {
        const reqStart = reqIndex - 1;
        const reqEnd = labelText.charAt(reqIndex - 1) == "[" ? labelText.indexOf("]") : labelText.indexOf(")");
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
        '<div class="tm-select-content"><div class="tm-select-content-label">' + featureName + '</div><div class="tm-select-content-req"></div><div class="tm-select-content-cost"></div></div>'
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
          "[Req. {0} / {1}]".localize().format(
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
    tagMod.convertSelectItem = function(itemElement) {
      itemElement.find(".selectionPip").remove();
      itemElement.find("div").each(function() {
        const row = $(this);
        if (row.text().indexOf("Effect: ".localize()) == 0) {
          row.remove();
        }
      });
      tagMod.convertSelectItemContent(itemElement.find(".featureContent"));
    };
    tagMod.convertSelectList = function(listElement, options) {
      if (options == null) {
        options = {};
      }
      listElement.find(".selectableGameFeatureItem").each(function() {
        tagMod.convertSelectItem($(this));
      });
      listElement.find(".featureSelectionCategoryHeading").each(function() {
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
      listElement.find(".featureSelectionCategoryHeading, .selectableGameFeatureItem").each(function() {
        const element = $(this);
        if (element.hasClass("featureSelectionCategoryHeading")) {
          let addTabPanel = function(label) {
            const panelId = "tm-tab-" + GameManager.getGUID();
            tabTitles.append('<li><a href="#' + panelId + '">' + label + "</a></li>");
            tabPanels.append(
              '<div id="' + panelId + '" data-label="' + label + '" class="tm-tabs-content-item"></div>'
            );
            activePanel = tabPanels.find("#" + panelId);
          };
          __name(addTabPanel, "addTabPanel");
          const categoryLabel = element.text().trim();
          if (options.tabMerge != null && options.tabMerge[categoryLabel] != null) {
            if (tabPanels.find(".tm-tabs-content-item[data-label='" + options.tabMerge[categoryLabel] + "']").length == 0) {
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
    tagMod.getHint = function(value) {
      if (value >= 1) {
        return "+++";
      }
      if (value >= 0.5) {
        return "++";
      }
      return "+";
    };
    tagMod.getFriendlyStat = function(value) {
      return Math.floor(500 * value).toString();
    };
    tagMod.getFriendlyEfficiency = function(value) {
      return Math.floor(100 * value).toString();
    };
    tagMod.setupListDisplay = function(listContainer, detailContainer, items, renderDetail, filterItem) {
      listContainer.empty();
      let isFirstItem = true;
      for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
        const item = items[itemIndex];
        let listButton = null;
        if (filterItem != null) {
          listButton = filterItem(item, itemIndex);
          if (listButton === false) {
            continue;
          }
        }
        if (listButton === null || listButton === true) {
          listButton = $(
            '<div class="btn-tm-action btn-tm-action-light btn-tm-list-select' + (isFirstItem ? " selected" : "") + '">' + item.name + "</div>"
          );
        }
        listButton.click(function(event) {
          const button = $(event.currentTarget);
          listContainer.find(".btn-tm-list-select").removeClass("selected");
          button.addClass("selected");
          showSelectedItem(item);
        });
        listContainer.append(listButton);
        isFirstItem = false;
      }
      function showSelectedItem(selectedItem) {
        detailContainer.empty().append(renderDetail(selectedItem, items.indexOf(selectedItem)));
      }
      __name(showSelectedItem, "showSelectedItem");
      if (items.length > 0) {
        showSelectedItem(items[0]);
      }
    };
    tagMod.setupSingleContainerListDisplay = function(container, items, renderDetail, filterItem) {
      container.empty().append(
        '<div class="tm-list-select"><div class="tm-list-select-left"></div><div class="tm-list-select-right"><div class="tm-list-select-list"></div></div></div>'
      );
      tagMod.setupListDisplay(
        container.find(".tm-list-select-list"),
        container.find(".tm-list-select-left"),
        items,
        renderDetail,
        filterItem
      );
    };
    tagMod.getGameTopicGenreString = function(game) {
      if (game.secondGenre) {
        return game.topic.name + "/" + game.genre.name + "-" + game.secondGenre.name;
      }
      return game.topic.name + "/" + game.genre.name;
    };
    tagMod.getAverageGameScore = function(game) {
      return game.reviews.average(function(review) {
        return review.score;
      });
    };
    tagMod.moveModal = function(element, offsetX, offsetY) {
      const modal = element.closest(".simplemodal-container");
      modal.css("left", parseFloat(modal.css("left")) + offsetX + "px");
      modal.css("top", parseFloat(modal.css("top")) + offsetY + "px");
    };
    tagMod.getConsoleGenerationString = function(consolePlatform) {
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
    tagMod.getConsoleCost = function(consolePlatform) {
      const modData = TechTycoon.getDataStore("TAGMod").data;
      function easeInOutCubic(t, start, change, duration) {
        const scaled = t / duration;
        const squared = scaled * scaled;
        const cubed = squared * scaled;
        return start + change * (-0.5 * cubed * scaled + 3 * squared * squared + -3.5 * cubed + 2 * squared);
      }
      __name(easeInOutCubic, "easeInOutCubic");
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
    tagMod.staffAvailableToWork = function(staffMember) {
      return staffMember.state != CharacterState.Researching && staffMember.state != CharacterState.Training && staffMember.state != CharacterState.Vacation;
    };
    tagMod.getIconClassFromCategory = function(categoryName) {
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
  }
  __name(installUtilities, "installUtilities");

  // src/presentation/tag/overrides.js
  function installOverrides() {
    Knowledge.getAudienceHintHtml = function(audienceWeights, showLabels) {
      let html = '<div class="tm-audience-hint-wrapper' + (showLabels ? "" : " tm-audience-hint-wrapper-condensed") + '">';
      if (!audienceWeights || audienceWeights.sum() === 0) {
        return "";
      }
      function buildAudienceHint(ratingId, weight) {
        if (!weight || weight == 0) {
          return "";
        }
        const adjustment = Knowledge.getFactorAdj(weight);
        return '<div class="tm-audience-hint tm-audience-hint-' + ratingId + '"><div class="tm-audience-hint-label ' + (adjustment.startsWith("+") ? "green" : "red") + '">' + adjustment + '</div><img class="tm-audience-hint-rating" src="' + (MOD_DIR + "Img/Ratings/" + ratingId + ".png") + '" /></div>';
      }
      __name(buildAudienceHint, "buildAudienceHint");
      html += buildAudienceHint("young", audienceWeights[0]);
      html += buildAudienceHint("everyone", audienceWeights[1]);
      html += buildAudienceHint("mature", audienceWeights[2]);
      return html + "</div>";
    };
    Knowledge.getPlatformGenreHintHtml = function(company, platform) {
      let html = "";
      function formatGenreHint(genre, weight) {
        if (!weight || weight == 0) {
          return "";
        }
        const adjustment = Knowledge.getFactorAdj(weight);
        const colorClass = adjustment.startsWith("+") ? "green" : "red";
        return ' <span>{0}</span> <span class="{1}">{2}</span>'.format(
          genre.name,
          colorClass,
          "{0}".format(adjustment)
        );
      }
      __name(formatGenreHint, "formatGenreHint");
      const genres = General.getAvailableGenres(company);
      const genreWeights = Knowledge.getPlatformGenreWeightingKnowledge(company, platform);
      if (!genreWeights || genreWeights.sum() === 0) {
        return html + " <span>{0}</span>".format("Unknown".localize());
      }
      for (let genreIndex = 0; genreIndex < genres.length; genreIndex++) {
        html += formatGenreHint(genres[genreIndex], genreWeights[genreIndex]);
      }
      return html;
    };
    const baseTypewrite = jQuery.fn.typewrite;
    jQuery.fn.typewrite = function() {
      if (TechTycoon.getDataStore("TAGMod").settings["insta-typewriter"]) {
        arguments[0].delay = 0;
      }
      return baseTypewrite.apply(this, arguments);
    };
  }
  __name(installOverrides, "installOverrides");

  // src/presentation/tag/settings.js
  function installSettings() {
    const settingsConfig = [
      { name: "dark-mode", label: "Dark Mode".localize(), defaultValue: false, group: "display" },
      { name: "insta-reviews", label: "Insta Reviews".localize(), defaultValue: false, group: "instant" },
      {
        name: "insta-convention",
        label: "Insta Convention".localize(),
        defaultValue: false,
        group: "instant"
      },
      {
        name: "insta-typewriter",
        label: "Insta Typewriter".localize(),
        defaultValue: false,
        group: "instant"
      }
    ];
    const storedSettings = TechTycoon.getDataStore("TAGMod").settings;
    const settingsPanel = $('<div class="tm-settings-tab"></div>');
    for (let settingIndex = 0; settingIndex < settingsConfig.length; settingIndex++) {
      let setting = settingsConfig[settingIndex];
      appendSettingsHeading(settingsPanel, settingIndex);
      appendSettingsSelect(settingsPanel, setting, storedSettings);
    }
    TechTycoon.addSettingsTab("TAG Interface".localize(), settingsPanel);
  }
  __name(installSettings, "installSettings");
  function appendSettingsHeading(settingsPanel, settingIndex) {
    if (settingIndex == 0) {
      settingsPanel.append("<h2>{0}</h2>".format("TAG Dark Mode".localize()));
    } else if (settingIndex == 1) {
      settingsPanel.append("<br/><br/><h2>{0}</h2>".format("Animation Settings".localize()));
    }
  }
  __name(appendSettingsHeading, "appendSettingsHeading");
  function appendSettingsSelect(settingsPanel, setting, storedSettings) {
    settingsPanel.append("<h3>{0}</h3>".format(setting.label));
    const selectHtml = ('<select class="tm-settings-' + setting.name + '"><option value="on">{0}</option><option value="off">{1}</option></select>').format("On".localize(), "Off".localize());
    settingsPanel.append(selectHtml);
    const select = settingsPanel.find(".tm-settings-" + setting.name);
    const currentValue = (null != storedSettings[setting.name] ? storedSettings[setting.name] : setting.defaultValue) ? "on" : "off";
    select.val(currentValue).change(function() {
      storedSettings[setting.name] = $(this).val() == "on";
      DataStore.saveSettings();
      if (setting.name == "dark-mode") {
        applyDarkModeSetting();
      }
    });
  }
  __name(appendSettingsSelect, "appendSettingsSelect");
  function applyDarkModeSetting() {
    $("body").toggleClass("dark-mode", TechTycoon.getDataStore("TAGMod").settings["dark-mode"]);
    if (VisualsManager.gameStatusBar) {
      VisualsManager.gameStatusBar.redraw();
      VisualsManager.gameStatusBar.designPoints.drawMainShape();
      VisualsManager.gameStatusBar.bugs.drawMainShape();
      VisualsManager.gameStatusBar.technologyPoints.drawMainShape();
      VisualsManager.researchPoints.drawMainShape();
    }
  }
  __name(applyDarkModeSetting, "applyDarkModeSetting");

  // src/presentation/tag/resources-transform.js
  function installResourceStyles() {
    restyleMainMenuButtons();
    restyleResourceButtons();
    restyleCharacterSetupButtons();
    restyleProjectDialogs();
  }
  __name(installResourceStyles, "installResourceStyles");
  function restyleMainMenuButtons() {
    $("#mainMenu .exitButton, #mainMenu .orangeButton").removeClass("deleteButton orangeButton").addClass("btn-tm-icon");
  }
  __name(restyleMainMenuButtons, "restyleMainMenuButtons");
  function restyleResourceButtons() {
    $("#resources .selectorButton.orangeButton").removeClass("orangeButton").addClass("btn-tm-action");
    $("#resources .selectorButton.deleteButton").removeClass("deleteButton").addClass("btn-tm-action btn-tm-action-danger");
    $("#resources .selectorButton.confirmActionButton").addClass("btn-tm-action btn-tm-action-success");
    $("#resources .selectorButton.cancelActionButton").addClass("btn-tm-action btn-tm-action-danger");
    $("#resources .notificationTwoOptions .notificationOption1").addClass("btn-tm-action-success");
    $("#resources .notificationTwoOptions .notificationOption2").addClass("btn-tm-action-danger");
  }
  __name(restyleResourceButtons, "restyleResourceButtons");
  function restyleCharacterSetupButtons() {
    $(".characterSexSelectionButton").addClass(
      "btn-tm-icon btn-tm-icon-only btn-highlight btn-red-purple"
    );
    $(".characterSexSelectionButton.femaleSex").removeClass("btn-red-purple").addClass("btn-girl-pink");
    $(".characterSexSelectionButton.maleSex").removeClass("btn-red-purple").addClass("btn-boy-blue");
    $(".characterPreviewContainer .baseButton").addClass(
      "btn-tm-icon btn-tm-icon-only btn-highlight btn-red-orange"
    );
    $(".characterSexSelectionButton .randomSexButton").remove();
    $(".characterSexSelectionButton").html(tagIcon("random_dice_white.svg"));
    $(".characterSexSelectionButton.femaleSex").html(tagIcon("female_icon_white.svg"));
    $(".characterSexSelectionButton.maleSex").html(tagIcon("male_icon_white.svg"));
    $(".characterPreviewArrowButton").not(".saveSlotOptions").html(tagIcon("right_pointing_arrowes_white.svg"));
  }
  __name(restyleCharacterSetupButtons, "restyleCharacterSetupButtons");
  function restyleProjectDialogs() {
    $("#selectFeatureMenuTemplate").find(".featureDurationPreviewTitle").html("Time Allocation".localize());
    $("#releaseGameDialog .trashGameButton").insertBefore("#releaseGameDialog .okButton");
    $("#releaseGameDialog .okButton").addClass("btn-tm-action-success");
    $("#startResearchButton, #createEngineButton").addClass("btn-tm-action");
  }
  __name(restyleProjectDialogs, "restyleProjectDialogs");
  function tagIcon(fileName) {
    return '<div class="iconContainer"><img src="' + MOD_DIR + "Img/icon-svgs/white/" + fileName + '"></div>';
  }
  __name(tagIcon, "tagIcon");

  // src/presentation/tag/gameloop.js
  function installGameLoop() {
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
    __name(ensureCompanyCache, "ensureCompanyCache");
    function getRevenueDataStore() {
      const data = TechTycoon.getDataStore("TAGMod").data;
      if (data.revenue === void 0) {
        data.revenue = [];
      }
      return data;
    }
    __name(getRevenueDataStore, "getRevenueDataStore");
    function recordRevenueStat(type, id, value) {
      ensureCompanyCache();
      const dataStore = getRevenueDataStore();
      const existing = dataStore.revenue.find((entry) => {
        return tagMod.dateToInt(entry.date) == tagMod.dateToInt(cachedCompany.getCurrentDate()) && entry.type == type && entry.id == id;
      });
      if (existing != null) {
        dataStore.revenue.remove(existing);
      }
      dataStore.revenue.push({
        date: cachedCompany.getCurrentDate(),
        type,
        id,
        value
      });
    }
    __name(recordRevenueStat, "recordRevenueStat");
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
          if (bucket.lastDate != -1 && Math.floor(dateIndex / periodSize) != Math.floor(bucket.lastDate / periodSize)) {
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
    __name(queryStat, "queryStat");
    function pushAggregatedStat(results, bucket, options) {
      if (options.aggregation == "average") {
        results.push({
          date: tagMod.intToDate(bucket.lastDate),
          value: bucket.value / bucket.count
        });
      } else {
        results.push({
          date: tagMod.intToDate(bucket.lastDate),
          value: bucket.value
        });
      }
    }
    __name(pushAggregatedStat, "pushAggregatedStat");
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
    __name(queryStatPrevMonth, "queryStatPrevMonth");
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
    __name(queryStatMonth, "queryStatMonth");
    function recordWeeklySales() {
      for (let gameIndex = 0; gameIndex < cachedCompany.gameLog.length; gameIndex++) {
        let game = cachedCompany.gameLog[gameIndex];
        if (game.isOnSale() && game.salesCashLog.length > 0) {
          recordRevenueStat("game.sales", game.id, game.salesCashLog.last());
        }
      }
      for (let platformIndex = 0; platformIndex < cachedCompany.licencedPlatforms.length; platformIndex++) {
        let platform = cachedCompany.licencedPlatforms[platformIndex];
        if (platform.isCustom && !platform.soldOut && platform.salesCashLog.length > 0) {
          recordRevenueStat("console.sales", platform.id, platform.salesCashLog.last());
        }
      }
    }
    __name(recordWeeklySales, "recordWeeklySales");
    function recordMonthlySummary() {
      let totalSalary = 0;
      for (let staffIndex = 0; staffIndex < cachedCompany.staff.length; staffIndex++) {
        totalSalary += cachedCompany.staff[staffIndex].salary;
      }
      recordRevenueStat("staff.salary", null, totalSalary);
      const rndBudget = cachedCompany.flags.rndBudget != null ? cachedCompany.flags.rndBudget * GameManager.MAX_RND_COST : 0;
      recordRevenueStat("rnd.budget", null, rndBudget);
      const hwBudget = cachedCompany.flags.hwBudget != null ? cachedCompany.flags.hwBudget * GameManager.MAX_HW_COST : 0;
      recordRevenueStat("hardware.budget", null, hwBudget);
      cachedCompany.tmMonthlyRevenue = queryStatPrevMonth(["game.sales"]) + queryStatPrevMonth(["console.sales"]);
      cachedCompany.tmMonthlyCost = General.getMonthlyCosts(cachedCompany) + queryStatMonth(["rnd.budget"]) + queryStatMonth(["hardware.budget"]);
      recordRevenueStat("revenue", null, cachedCompany.tmMonthlyRevenue);
      recordRevenueStat("cost", null, cachedCompany.tmMonthlyCost);
    }
    __name(recordMonthlySummary, "recordMonthlySummary");
    TechTycoon.on(TechTycoon.eventKeys.saves.loading, ensureCompanyCache);
    TechTycoon.on(TechTycoon.eventKeys.gameplay.weekProceeded, function() {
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
  __name(installGameLoop, "installGameLoop");

  // src/presentation/tag/contextmenu.js
  function installContextMenu() {
    const baseShowContextMenu = UI.showContextMenu.bind(UI);
    UI.showContextMenu = function(menuItems, event) {
      for (let itemIndex = 0; itemIndex < menuItems.length; itemIndex++) {
        if (menuItems[itemIndex].icon == "./images/context menu icons/icon_game_report.svg" || menuItems[itemIndex].icon == "./images/context menu icons/icon_staff.svg") {
          menuItems.splice(itemIndex, 1);
          itemIndex--;
        }
      }
      baseShowContextMenu(menuItems, event);
      const character = UI.getCharUnderCursor();
      let isStaffMenu = false;
      let isFirstUnknownItem = true;
      if (character) {
        if (GameManager.company.currentLevel > 1) {
          $("#contextMenu").addClass("tm-staff-menu");
          isStaffMenu = true;
        } else {
          $("#contextMenu").addClass("tm-general-menu");
        }
        $("#contextMenu").prepend(tagMod.buildStaffItem(character));
      } else {
        $("#contextMenu").addClass("tm-general-menu");
      }
      $("#contextMenu .contextMenuItem").removeClass("contextMenuItem contextMenuButton showState").addClass("btn-tm-icon" + (isStaffMenu ? " btn-tm-icon-only" : ""));
      $("#contextMenu .btn-tm-icon").each(function(buttonIndex) {
        if (buttonIndex >= menuItems.length) {
          return;
        }
        const button = $(this);
        const menuItem = menuItems[buttonIndex];
        const iconPath = menuItem.icon || menuItem.label;
        let label = menuItem.label;
        let iconName = "";
        let buttonClass = "";
        let isUnknown = false;
        switch (iconPath) {
          case "./images/context menu icons/icon_new_game.svg":
            iconName = "plus";
            label = "New Game".localize();
            buttonClass = "newGameButton btn-moss-green";
            break;
          case "./images/context menu icons/icon_sequel.svg":
            iconName = "plusPlus";
            label = "Sequel".localize();
            buttonClass = "sequelButton btn-moss-green";
            break;
          case "./images/context menu icons/icon_contract.svg":
            iconName = "triBars";
            label = "Contracts".localize();
            buttonClass = "contractButton btn-intense-orange";
            break;
          case "./images/context menu icons/icon_game_history.svg":
            iconName = "hourglass";
            label = "Game History".localize();
            buttonClass = "gameHistoryButton btn-purple-blue";
            break;
          case "./images/context menu icons/icon_search.svg":
            iconName = "rndBottleWhite";
            label = "Start Research".localize();
            buttonClass = "researchButton btn-research-blue";
            break;
          case "./images/context menu icons/icon_customengine.svg":
            iconName = "gearWheel";
            label = "Engine Development".localize();
            buttonClass = "ctxEngineButton btn-hot-pink";
            break;
          case "./images/context menu icons/icon_train.svg":
            iconName = "ribbon";
            label = "Train".localize();
            buttonClass = "trainButton btn-ice-teal";
            break;
          case "./images/context menu icons/icon_staff_fire.svg":
            iconName = "flame";
            label = "Fire".localize();
            buttonClass = "fireButton btn-deep-red";
            break;
          case "./images/context menu icons/icon_vacation.svg":
            iconName = "beachBall";
            label = "Send on Vacation".localize();
            buttonClass = "vacationButton btn-pumpkin-yellow";
            break;
          case "./images/context menu icons/icon_marketing.svg":
            iconName = "star";
            label = "Marketing".localize();
            buttonClass = "marketingButton btn-gold";
            break;
          case "./images/context menu icons/icon_publishingdeal.svg":
            iconName = "doubleMoneySign";
            label = "Publisher Deals".localize();
            buttonClass = "publishingButton btn-velvet-red";
            break;
          case "./images/context menu icons/icon_patch.svg":
            iconName = "chip";
            label = "Develop Patch".localize();
            buttonClass = "patchButton btn-light-purple-blue";
            break;
          case "./images/workstation/icon_workstation.svg":
            iconName = "computer";
            buttonClass = "btn-ice-teal";
            break;
          case "./images/context menu icons/icon_cloud_up.svg":
            iconName = "chevron";
            label = "Upload".localize();
            buttonClass = "uploadButton btn-ice-teal";
            break;
          case "./images/context menu icons/icon_cloud_down.svg":
            iconName = "chevron";
            label = "Download".localize();
            buttonClass = "downloadButton btn-moss-green";
            break;
          case "./images/context menu icons/icon_save_delete.svg":
            iconName = "x";
            label = "Delete".localize();
            buttonClass = "deleteButton btn-velvet-red";
            break;
          case "Start Project...".localize():
            iconName = "rndBottleWhite";
            label = "Start Research".localize();
            buttonClass = "rndResearchButton btn-research-blue";
            break;
          case "Cancel Project...".localize():
            iconName = "x";
            label = "Cancel Project".localize();
            buttonClass = "rndCancelButton btn-velvet-red";
            break;
          case "Develop Console...".localize():
            iconName = "console";
            label = "Develop Console".localize();
            buttonClass = "developConsoleButton btn-ice-teal";
            break;
          case "Take off market".localize():
            iconName = "x";
            label = "Take Off Market".localize();
            buttonClass = "takeOffMarketButton btn-velvet-red";
            break;
          case "./images/context menu icons/icon_expansion_pack.svg":
            iconName = "expansion";
            label = "Develop Expansion Pack".localize();
            buttonClass = "expansionPackButton btn-feature-blue";
            break;
          default:
            isUnknown = true;
        }
        if (!isUnknown) {
          button.find(".iconContainer").html('<img src="' + MOD_DIR + "Img/SVG/tag-" + iconName + '.svg" />');
        }
        button.find(".label").text(label);
        button.addClass(buttonClass);
        if (isUnknown) {
          button.removeClass("btn-tm-icon-only").addClass("btn-tm-context-unknown");
          if (isFirstUnknownItem) {
            if (isStaffMenu) {
              button.css("margin-top", "60px");
            }
            isFirstUnknownItem = false;
          }
        }
      });
    };
    const baseCloseContextMenu = UI.closeContextMenu.bind(UI);
    UI.closeContextMenu = function(menuElement, keepOpen) {
      baseCloseContextMenu();
      if (!menuElement) {
        menuElement = $("#contextMenu");
      }
      if (menuElement) {
        menuElement.remove();
      }
    };
  }
  __name(installContextMenu, "installContextMenu");

  // src/presentation/tag/modals.js
  function installModals() {
    UI.closeButtonTemplate = '<div class="closeDialogButton fontCharacterButton icon-remove btn-tm-icon btn-tm-icon-only btn-tm-icon-only-lg btn-velvet-red exitButton"><div class="iconContainer"><img src="' + MOD_DIR + 'Img/MainMenuIcons/x.png"></div></div>';
    $(".closeDialogButton").addClass("btn-tm-icon btn-tm-icon-only exitButton");
    tagMod.patch(UI, "_showNotification", function(notification) {
      if (notification && notification.options && notification.options.length >= 3) {
        $(".notificationThreeOptions .notificationOption3").show();
      }
    });
  }
  __name(installModals, "installModals");

  // src/presentation/tag/format.js
  function tmCommas(value) {
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  __name(tmCommas, "tmCommas");
  function tmPrettyCash(value) {
    const isNegative = value < 0;
    return (isNegative ? "-" : "") + "$" + tmCommas(Math.abs(value));
  }
  __name(tmPrettyCash, "tmPrettyCash");
  function tmPrettyCashHtml(value, invertColors) {
    let isNegative = value < 0;
    if (invertColors) {
      isNegative = !isNegative;
    }
    return (isNegative ? '<span class="red">' : '<span class="green">') + tmPrettyCash(value) + "</span>";
  }
  __name(tmPrettyCashHtml, "tmPrettyCashHtml");
  function tmPrettyDelta(value) {
    if (value == 0) {
      return "0";
    }
    return (value < 0 ? "-" : "+") + tmCommas(Math.abs(value));
  }
  __name(tmPrettyDelta, "tmPrettyDelta");
  function tmPrettyDeltaHtml(value, invertColors) {
    if (value == 0) {
      return "<span>0</span>";
    }
    let isNegative = value < 0;
    if (invertColors) {
      isNegative = !isNegative;
    }
    return (isNegative ? '<span class="red">' : '<span class="green">') + tmPrettyDelta(value) + "</span>";
  }
  __name(tmPrettyDeltaHtml, "tmPrettyDeltaHtml");
  function htmlSmallDec(value, decimals) {
    const text = Math.roundToDecimals(value, decimals).toString();
    const dotIndex = text.indexOf(".");
    if (dotIndex != -1) {
      return '<span class="tm-dec-big">' + text.substr(0, dotIndex + 1) + '</span><span class="tm-dec-small">' + text.substr(dotIndex + 1) + "</span>";
    }
    return text;
  }
  __name(htmlSmallDec, "htmlSmallDec");

  // src/presentation/tag/review-circle.js
  function applyReviewCircle(container, score, skipAnimation, gradientColors, maxScore, updateOnProgress) {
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
        fill: { gradient: gradientColors, gradientAngle: Math.PI / 4 }
      });
      if (skipAnimation) {
        container.find(".tm-review-fancy").css("-webkit-transition", "none");
      }
      setTimeout(function() {
        container.find(".tm-review-fancy").css("-webkit-transform", "scale(1.02)");
      }, 0);
    }
    __name(showFancyCircle, "showFancyCircle");
    scoreElement.css("font-size", outerSize * 0.018 + "rem");
    if (skipAnimation || updateOnProgress) {
      scoreElement.html(displayText != null ? displayText : htmlSmallDec(score, decimals));
    }
    const progressWidget = container.find(".tagReviewRating").circleProgress({
      value: score / maxScore,
      size: outerSize * 0.8,
      thickness: outerSize * 0.12,
      startAngle: Math.PI / 2,
      animation: skipAnimation ? null : { duration: 800 },
      emptyFill: "rgba(0,0,0,0)",
      fill: { gradient: gradientColors, gradientAngle: Math.PI / 4 }
    }).on("circle-animation-progress", function(event, animation, progress) {
      if (!updateOnProgress) {
        scoreElement.html(htmlSmallDec(progress * maxScore, decimals));
      }
    }).on("circle-animation-end", function() {
      showFancyCircle();
    });
    if (skipAnimation) {
      showFancyCircle();
    }
    return progressWidget;
  }
  __name(applyReviewCircle, "applyReviewCircle");
  function generateReviewCircle(container, size, score, skipAnimation, gradientColors, maxScore) {
    container.empty().append(
      '<div class="tagReviewCircleOuter" style="width:' + size + "px;height:" + size + 'px;"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div> </div> </div>'
    );
    return applyReviewCircle(container, score, skipAnimation, gradientColors, maxScore);
  }
  __name(generateReviewCircle, "generateReviewCircle");

  // src/presentation/tag/hud.js
  function installCanvasHud() {
    function getBackgroundGradientColors() {
      return TechTycoon.getDataStore("TAGMod").settings["dark-mode"] ? ["#363940", "#474b53"] : ["#f2f2f2", "#e5eef3"];
    }
    __name(getBackgroundGradientColors, "getBackgroundGradientColors");
    function getPrimaryTextColor() {
      return TechTycoon.getDataStore("TAGMod").settings["dark-mode"] ? "#c1cedf" : "#4c5660";
    }
    __name(getPrimaryTextColor, "getPrimaryTextColor");
    runtimeGlobals.DESIGN_POINTS_COLOR = "#c22e5e";
    runtimeGlobals.TECHNOLOGY_POINTS_COLOR = "#1c9aa6";
    runtimeGlobals.RESEARCH_POINTS_COLOR = "#0080bf";
    runtimeGlobals.BUGS_COLOR = "#f25721";
    const BUGS_GRADIENT_COLORS = ["#f7941d", "#ed1c24"];
    const DESIGN_GRADIENT_COLORS = ["#f64646", "#951a74"];
    const TECHNOLOGY_GRADIENT_COLORS = ["#1abc9c", "#1e79b0"];
    const RESEARCH_GRADIENT_COLORS = ["#00b1ff", "#004977"];
    GameStatusBar.prototype.redraw = function() {
      this.width = 300;
      this.textContainerHeight = 86;
      const graphics = this.mainShape.graphics;
      graphics.beginLinearGradientFill(
        getBackgroundGradientColors(),
        [0, 1],
        0,
        0,
        0,
        this.textContainerHeight
      );
      graphics.drawRoundRect(0, 0, this.width, this.textContainerHeight, 9);
      this.mainShape.shadow = this.mainShape.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.30)", 0, 3, 7);
      graphics.closePath();
      this.progressBar.y = this.textContainerHeight - 30;
      this.progressBar.x = 35;
      this.progressBar.height = 24;
      this.progressBar.width = 225;
      this.progressBar.color = "#00aeef";
      this.gameName.font = "18pt 'Roboto', sans-serif";
      this.gameName.color = getPrimaryTextColor();
      this.gameDetailText.font = "8pt 'Roboto', sans-serif";
      this.gameDetailText.color = "#8a9398";
      this.gameDetailText.y = this.textContainerHeight - 35;
      this.stateText.font = "10pt 'Roboto', sans-serif";
      this.stateText.shadow = null;
      this.stateText.y = this.textContainerHeight - 13;
      this.stateText.x = this.width / 2;
    };
    GameStatusBar.prototype.startDevelopment = function() {
      createjs.Tween.get(this.designPoints).to({ alpha: 1 }, 400);
      createjs.Tween.get(this.technologyPoints).to({ alpha: 1 }, 400);
      createjs.Tween.get(this.bugs).to({ alpha: 1 }, 400);
      createjs.Tween.get(this.gameName).to({ alpha: 1 }, 400);
      this.stateText.shadow = null;
      this.stateText.color = "DimGray";
      createjs.Tween.get(this.stateText).to({ alpha: 1 }, 400);
      this.gameName.font = "18pt 'Roboto', sans-serif";
      this.gameName.color = getPrimaryTextColor();
      this.gameDetailText.font = "10pt 'Roboto', sans-serif";
      this.gameDetailText.color = "#8a9398";
      this.stateText.font = "10pt 'Roboto', sans-serif";
      this.stateText.shadow = null;
    };
    GameStatusBar.prototype.updateGameNameText = function(gameNameText) {
      let nameLabel;
      const childIndex = this.children.indexOf(this.gameName);
      this.removeChild(this.gameName);
      let fontSize = 18;
      do {
        let fontStyle = "{0}pt {1}".format(fontSize, "Roboto");
        nameLabel = new createjs.Text(gameNameText, fontStyle, getPrimaryTextColor());
        fontSize -= 2;
      } while (1.1 * nameLabel.getMeasuredWidth() > this.width && 10 < fontSize);
      nameLabel.textAlign = "center";
      nameLabel.textBaseline = "middle";
      nameLabel.lineHeight = nameLabel.getMeasuredLineHeight();
      nameLabel.y = this.textContainerHeight / 4;
      nameLabel.x = 30 + (this.width - 60) / 2;
      nameLabel.maxWidth = this.width - 60;
      this.gameName = nameLabel;
      this.addChildAt(this.gameName, childIndex);
    };
    GameStatusBar.prototype.updateProgress = function(progress, animate, duration) {
      duration || (duration = 400);
      if (progress && !isNaN(progress)) {
        if (animate && 0 < progress) {
          createjs.Tween.get(this.progressBar).to({ progress }, duration);
        } else {
          this.progressBar.progress = progress;
        }
        if (0 === this.progressBar.alpha) {
          createjs.Tween.get(this.progressBar).to({ alpha: 1 }, duration);
          this.stateText.color = "white";
          this.stateText.shadow = new createjs.Shadow("rgba(0, 0, 0, 0.3)", 0, 1, 1);
        }
      } else if (1 === this.progressBar.alpha) {
        createjs.Tween.get(this.progressBar).to({ alpha: 0 }, duration);
        this.stateText.shadow = null;
        this.stateText.color = "DimGray";
      }
    };
    PointsDisplayVisual.prototype.pulse = function(callback) {
      createjs.Tween.get(this.mainShape).to({ scaleX: 1.2, scaleY: 1.2 }, 100).to({ scaleX: 1, scaleY: 1 }, 100).call(function() {
        callback && callback();
      });
    };
    PointsDisplayVisual.prototype.onTick = function() {
      if (this.isInvalid) {
        this.drawMainShape();
        this.text.y = 36;
        this.text.x = 34;
      }
      if (this.text.text != Math.floor(this.points)) {
        this.text.text = Math.floor(this.points);
        if (SettingsGameplay.isTextCacheEnabled()) {
          this.textIsCached || (this.text.cache(-50, -50, 100, 100), this.textIsCached = true);
          this.text.updateCache();
        }
      }
      this.isInvalid = false;
    };
    PointsDisplayVisual.prototype.drawMainShape = function() {
      this.size = 55;
      this.mainShape.regX = this.size / 2;
      this.mainShape.regY = this.size / 2;
      let graphics = this.mainShape.graphics;
      if (graphics.clear(), this.captionText.text == "Bugs".localize()) {
        this.theGradient = BUGS_GRADIENT_COLORS;
        if (10 < "Research".localize().length) {
          this.x -= 20;
        }
      } else if (this.captionText.text == "Design".localize()) {
        this.theGradient = DESIGN_GRADIENT_COLORS;
        this.innerContainer.x = -8;
      } else if (this.captionText.text == "Technology".localize()) {
        this.theGradient = TECHNOLOGY_GRADIENT_COLORS;
      } else if (this.captionText.text == "Research".localize()) {
        this.theGradient = RESEARCH_GRADIENT_COLORS;
        this.innerContainer.x = -18;
        if (10 < "Research".localize().length) {
          this.x += 20;
        }
      } else if (this.captionText.text == "Remaining".localize()) {
        this.theGradient = TECHNOLOGY_GRADIENT_COLORS;
        this.innerContainer.x = -18;
        this.x += this.size / 4;
        this.y += this.size / 4;
      }
      this.removeChild(this.text);
      this.removeChild(this.mainShape);
      this.captionBorder.y = 47;
      this.captionText.color = "white";
      this.captionText.font = "600 9pt 'Roboto', sans-serif";
      this.captionText.x = (this.size + 14) / 2 - this.captionText.getMeasuredWidth() / 2;
      this.captionText.y = 40;
      if (this.outerShape) {
        this.outerShape.graphics.clear();
      } else {
        this.outerShape = new createjs.Shape();
        const outerShapeIndex = this.children.indexOf(this.mainShape);
        this.innerContainer.addChildAt(this.outerShape, outerShapeIndex + 1);
      }
      this.outerShape.graphics.beginLinearGradientFill(
        getBackgroundGradientColors(),
        [0, 1],
        0,
        0,
        0,
        90
      );
      this.outerShape.graphics.drawEllipse(0, 0, this.size + 13.75, this.size + 13.75);
      this.outerShape.shadow = this.outerShape.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.30)", 0, 5, 10);
      graphics.beginLinearGradientFill(this.theGradient, [0, 1], 0, 0, 0, 90);
      graphics.drawEllipse(0, 0, this.size, this.size);
      this.mainShape.shadow = this.mainShape.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.50)", 0, 1, 2);
      graphics.closePath();
      this.text.font = "600 14pt 'Roboto', sans-serif";
      this.text.color = "white";
      this.mainShape.x = this.size / 2 + 7;
      this.mainShape.y = this.size / 2 + 7;
      const captionBorderWidth = 20 + this.captionText.getMeasuredWidth();
      const captionBorderHeight = 12 + this.captionText.getMeasuredHeight();
      graphics = this.captionBorder.graphics;
      graphics.clear();
      graphics.beginLinearGradientFill(getBackgroundGradientColors(), [0, 1], 0, 0, 0, 90);
      this.captionText.color = getPrimaryTextColor();
      const captionBorderX = this.captionText.x - 10;
      const captionBorderY = this.captionText.y - 6;
      graphics.drawRoundRect(captionBorderX, captionBorderY, captionBorderWidth, captionBorderHeight, 5);
      graphics.closePath();
      this.captionBorder.shadow = this.captionBorder.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.50)", 0, 1, 2);
      if (0 === this.captionText.cacheID) {
        this.captionText.y = captionBorderY + 52 + captionBorderHeight / 2;
        if (SettingsGameplay.isTextCacheEnabled()) {
          this.captionText.cache(0, -15, 100, 25);
        }
      }
      this.innerContainer.addChild(this.text);
    };
    HypePointsVisual.prototype._redraw = function() {
      this.width = 220;
      this.height = 40;
      this.text.x = this.width / 2;
      this.text.y = this.height / 2 - 2 + 5;
      this.text.font = "13px Roboto";
      const barWidth = this.width;
      const barHeight = this.height;
      const borderGraphics = this.border.graphics;
      borderGraphics.clear();
      borderGraphics.beginLinearGradientFill(["#ed1c24", "#f26522"], [0, 1], 0, 0, 0, 90);
      this.border.shadow = this.border.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.30)", 0, 3, 7);
      borderGraphics.drawRoundRect(0, 0, barWidth, barHeight, 5);
      borderGraphics.closePath();
    };
    ProgressBarVisual.prototype.onTick = function() {
      if (0 != this.alpha) {
        let barWidth = this.width;
        let barHeight = this.height;
        const graphics = this.graphics;
        graphics.clear();
        graphics.beginFill("#8a9398");
        graphics.drawRoundRect(0, 0, barWidth, barHeight, 6);
        graphics.beginFill(this.color);
        let fillOffsetY = 0;
        if (this.isHorizontal) {
          barWidth *= this.progress.clamp(0, 1);
        } else {
          const fillHeight = barHeight * this.progress.clamp(0, 1);
          fillOffsetY = barHeight - fillHeight;
          barHeight = fillHeight;
        }
        graphics.drawRoundRect(0, fillOffsetY, barWidth, barHeight, 6);
        graphics.closePath();
      }
    };
    CharacterOverlay.prototype.spawnBugRemovePoint = function(pointId, unusedArg, duration, delay) {
      delay || (delay = 0);
      const random = new MersenneTwister(pointId);
      const bugShape = new createjs.Shape();
      bugShape.alpha = 0;
      const spawnOrigin = this._getSpawnPointOrigin();
      bugShape.x = spawnOrigin.x + 10 * random.random() * random.randomSign();
      bugShape.y = spawnOrigin.y - 40 + -20 * random.random();
      bugShape.regX = 5;
      bugShape.regY = 5;
      bugShape.scaleX = 0;
      bugShape.scaleY = 0;
      runtimeGlobals.BUGS_COLOR;
      const shapeGraphics = bugShape.graphics;
      shapeGraphics.beginLinearGradientFill(BUGS_GRADIENT_COLORS, [0, 1], 0, 0, 0, 90);
      shapeGraphics.beginStroke("white");
      shapeGraphics.setStrokeStyle(1);
      shapeGraphics.drawCircle(5, 5, 10);
      shapeGraphics.closePath();
      this.addChild(bugShape);
      const overlaySelf = this;
      const fadeDuration = duration / 8;
      const moveDuration = duration / 2;
      const capturedGameId = GameManager.gameId;
      GameManager.increaseSpawnedPoints();
      const tweens = [];
      const overlayRef = this;
      tweens.push(
        createjs.Tween.get(bugShape).wait(delay).to({ y: spawnOrigin.y - 80 - 60 * random.random() }, moveDuration, createjs.Ease.backIn).call(function() {
          if (capturedGameId == GameManager.gameId) {
            GameManager.decreaseBugs(1);
            VisualsManager.updatePoints();
            if (1 == GameManager.company.flags.currentZone) {
              Sound.playSoundOnce("bugDecrease", 0.2);
            }
            overlayRef.character.removeSpawnedPoint(pointId);
            GameManager.decreaseSpawnedPoints();
            VisualsManager.pulsePointsDisplay("br");
          }
        })
      );
      tweens.push(
        createjs.Tween.get(bugShape).wait(delay).to({ alpha: 1 }, fadeDuration).wait(moveDuration - 2 * fadeDuration).to({ alpha: 0 }, fadeDuration).call(function() {
          overlaySelf.removeChild(bugShape);
        })
      );
      tweens.push(
        createjs.Tween.get(bugShape).wait(delay).to({ scaleX: 1, scaleY: 1 }, 2 * fadeDuration, createjs.Ease.backOut)
      );
      return tweens;
    };
    CharacterOverlay.prototype.spawnPoint = function(pointId, pointType, duration, delay) {
      let pointContainer;
      if (delay || (delay = 0), this.spawnPointVisuals && this.spawnPointVisuals.gameId == GameManager.gameId) {
        if (GameFlags.GROUP_POINTS && pointType in this.spawnPointVisuals) {
          if (pointContainer = this.spawnPointVisuals[pointType]) {
            pointContainer.weight++;
            const currentScaleX = pointContainer.targetScaleX;
            const currentScaleY = pointContainer.targetScaleY;
            pointContainer.targetScaleX = Math.min(2, currentScaleX + 0.2);
            pointContainer.targetScaleY = Math.min(2, currentScaleY + 0.2);
            const scaleTween = createjs.Tween.get(pointContainer);
            if (scaleTween.isScaleTween = true, scaleTween.set({ scaleX: currentScaleX, scaleY: currentScaleY }).to({ scaleX: pointContainer.targetScaleX, scaleY: pointContainer.targetScaleY }, 100), pointContainer.ids.push(pointId), !pointContainer.textShape) {
              pointContainer.textShape = new createjs.Text(
                pointContainer.weight,
                "10pt {0}".format("Roboto"),
                "white"
              );
              pointContainer.textShape.textAlign = "center";
              pointContainer.textShape.textBaseline = "middle";
              pointContainer.textShape.x = 5;
              pointContainer.textShape.y = 6;
              pointContainer.addChild(pointContainer.textShape);
            }
            pointContainer.textShape.text = pointContainer.weight;
            GameManager.increaseSpawnedPoints();
            return [scaleTween];
          }
        }
      } else {
        this.spawnPointVisuals = { gameId: GameManager.gameId };
      }
      const random = new MersenneTwister(pointId);
      pointContainer = new createjs.Container();
      pointContainer.alpha = 0;
      const spawnOrigin = this._getSpawnPointOrigin();
      spawnOrigin.x += this.x;
      spawnOrigin.y += this.y;
      pointContainer.x = spawnOrigin.x + 10 * random.random() * random.randomSign();
      pointContainer.y = spawnOrigin.y + -20 * random.random();
      pointContainer.regX = 5;
      pointContainer.regY = 5;
      pointContainer.scaleX = 0;
      pointContainer.scaleY = 0;
      pointContainer.targetScaleX = 1;
      pointContainer.targetScaleY = 1;
      const pointColor = "t" === pointType || "e" === pointType ? runtimeGlobals.TECHNOLOGY_POINTS_COLOR : "d" === pointType ? runtimeGlobals.DESIGN_POINTS_COLOR : "b" === pointType ? runtimeGlobals.BUGS_COLOR : runtimeGlobals.RESEARCH_POINTS_COLOR;
      if (1 == GameManager.company.flags.currentZone) {
        Sound.playSpawnSound(pointType);
      }
      const circleShape = new createjs.Shape();
      pointContainer.addChild(circleShape);
      const shapeGraphics = circleShape.graphics;
      let gradientColors = [];
      switch (pointColor) {
        case runtimeGlobals.DESIGN_POINTS_COLOR:
          gradientColors = DESIGN_GRADIENT_COLORS;
          break;
        case runtimeGlobals.TECHNOLOGY_POINTS_COLOR:
          gradientColors = TECHNOLOGY_GRADIENT_COLORS;
          break;
        case runtimeGlobals.RESEARCH_POINTS_COLOR:
          gradientColors = RESEARCH_GRADIENT_COLORS;
          break;
        case runtimeGlobals.BUGS_COLOR:
          gradientColors = BUGS_GRADIENT_COLORS;
          break;
        default:
          gradientColors = TECHNOLOGY_GRADIENT_COLORS;
      }
      shapeGraphics.beginLinearGradientFill(gradientColors, [0, 1], 0, 0, 0, 90);
      shapeGraphics.beginStroke("white");
      shapeGraphics.setStrokeStyle(1);
      shapeGraphics.drawCircle(5, 5, 10);
      shapeGraphics.closePath();
      CanvasManager.characterStage.addChild(pointContainer);
      pointContainer.weight = 1;
      pointContainer.ids = [pointId];
      this.spawnPointVisuals[pointType] = pointContainer;
      const characterStage = CanvasManager.characterStage;
      const targetPosition = VisualsManager.getGlobalLocationOfPointsDisplay(pointType);
      const fadeDuration = duration / 8;
      const moveDuration = duration / 2;
      const capturedGameId = GameManager.gameId;
      GameManager.increaseSpawnedPoints();
      const tweens = [];
      const overlayRef = this;
      tweens.push(
        createjs.Tween.get(pointContainer).wait(delay).to({ y: spawnOrigin.y - 80 - 20 * random.random() }, moveDuration, createjs.Ease.backOut).call(function() {
          delete overlayRef.spawnPointVisuals[pointType];
        }).to({ x: targetPosition.x, y: targetPosition.y }, duration - moveDuration, createjs.Ease.quadIn).call(function() {
          if (capturedGameId == GameManager.gameId) {
            const pointWeight = pointContainer.weight;
            VisualsManager.pulsePointsDisplay(pointType);
            if ("t" === pointType) {
              if (GameManager.company.currentGame) {
                GameManager.company.currentGame.technologyPoints += pointWeight;
              } else if (GameManager.currentContract) {
                GameManager.currentContract.visualTRemaining -= pointWeight;
              }
            } else if ("d" === pointType) {
              if (GameManager.company.currentGame) {
                GameManager.company.currentGame.designPoints += pointWeight;
              } else if (GameManager.currentContract) {
                GameManager.currentContract.visualDRemaining -= pointWeight;
              }
            } else if ("r" === pointType) {
              GameManager.company.researchPoints += pointWeight;
            } else if ("e" === pointType) {
              GameManager.increaseDisplayEnginePoints(overlayRef.character, pointWeight);
            } else if ("b" === pointType && GameManager.company.currentGame) {
              GameManager.company.currentGame.bugs += pointWeight;
            }
            if (1 == GameManager.company.flags.currentZone) {
              Sound.playSpawnSound(pointType, true);
            }
            VisualsManager.updatePoints();
            for (let loopIndex = 0; loopIndex < pointContainer.ids.length; loopIndex++) {
              let spawnedPointId = pointContainer.ids[loopIndex];
              overlayRef.character.removeSpawnedPoint(spawnedPointId);
              GameManager.decreaseSpawnedPoints();
            }
            if ("r" != pointType && GameManager.currentFeature && "preparation" != GameManager.currentFeature.id) {
              Tutorial.gamePoints();
            }
          }
        })
      );
      tweens.push(
        createjs.Tween.get(pointContainer).wait(delay).to({ alpha: 1 }, fadeDuration).wait(duration - 2 * fadeDuration).to({ alpha: 0 }, fadeDuration).call(function() {
          characterStage.removeChild(pointContainer);
        })
      );
      tweens.push(
        createjs.Tween.get(pointContainer).wait(delay).to({ scaleX: 1, scaleY: 1 }, 2 * fadeDuration, createjs.Ease.backOut)
      );
      return tweens;
    };
  }
  __name(installCanvasHud, "installCanvasHud");
  function installStatusBar() {
    let trendContainer;
    $("body").append(
      ('<div id="tagBottomBar"> <div class="tagStatusBarItem"> <div class="tagTimeFans"><div class="tagTimeAll"><img class="timeIcon" src="' + MOD_DIR + 'Img/SVG/tag-clock.svg" width="28px"/><div id="tagDate">Y1 M1 W1</div><div class="tm-weekly-ticks"></div></div><div class="tagFansAll"><img class="fansIcon" src="' + MOD_DIR + 'Img/SVG/tag-fansIcon.svg" width="28px"/><div id="tagFans"><div class="tm-fans-text">5328</div></div></div></div> </div> <div class="tagStatusBarItem"> <div class="tagMoneyAll"><div class="creditsIcon">Cr.</div><div id="tagMoney"><div class="tm-money-text">800M</div></div></div> <div class="tagIncomeAll"><img src="' + MOD_DIR + 'Img/SVG/tag-moneyGain.svg" class="profitIcon"/><div id="tagIncome">800M</div></div> <div class="tagLossAll"><img src="' + MOD_DIR + 'Img/SVG/tag-moneyLoss.svg" class="profitIcon"/><div id="tagLoss">800M</div></div> </div> <div class="tagStatusBarItem tagInfoStatsButt tm-icon tm-icon-levels tm-icon-lg" onclick="tagMod.showInfoStats()"><span>{0}</span></div> <div class="tagStatusBarItem tagStaffButt tm-icon tm-icon-people tm-icon-lg" onclick="UI.showStaffList()"><span>{1}</span></div></div>').format("Info & Stats".localize(), "Staff".localize())
    );
    $("#speedIndicator").detach().appendTo("#tagBottomBar .tagTimeAll");
    $("#statusBar").remove();
    const updateFansDisplay = /* @__PURE__ */ __name(function(fans) {
      const fansText = UI.getShortNumberString(fans);
      $("#tagFans .tm-fans-text").text(fansText);
    }, "updateFansDisplay");
    const updateMoneyDisplay = /* @__PURE__ */ __name(function(cash) {
      let moneyText;
      if (1e6 <= Math.abs(cash)) {
        moneyText = "{0}M".localize().format(UI.getLongNumberString(Math.roundToDecimals(cash / 1e6, 1)));
      } else {
        const cashLocale = "{0}".localize().format(cash.toLocaleString());
        moneyText = cashLocale.substr(0, cashLocale.length - 3);
      }
      $("#tagMoney .tm-money-text").text(moneyText);
    }, "updateMoneyDisplay");
    const updateIncomeDisplay = /* @__PURE__ */ __name(function(revenue) {
      $("#tagIncome").text(UI.getShortNumberString(revenue));
    }, "updateIncomeDisplay");
    const updateLossDisplay = /* @__PURE__ */ __name(function(cost) {
      $("#tagLoss").text(UI.getShortNumberString(cost));
    }, "updateLossDisplay");
    const lastValues = {};
    function updateIfChanged(source, key, updater) {
      if (lastValues[key] != source[key]) {
        updater(source[key]);
        lastValues[key] = source[key];
      }
    }
    __name(updateIfChanged, "updateIfChanged");
    function showHudDelta(container, delta, unusedArg) {
      let colorClass = "green";
      if (delta < 0) {
        colorClass = "red";
      }
      container.append(
        '<div class="tm-hud-delta ' + colorClass + '">' + (0 < delta ? "+" : "") + UI.getShortNumberString(delta) + "</div>"
      );
      const deltaElement = container.find(".tm-hud-delta");
      setTimeout(function() {
        deltaElement.addClass("tm-hud-delta-end-pos");
      }, 0);
      setTimeout(function() {
        deltaElement.remove();
      }, 3e3);
    }
    __name(showHudDelta, "showHudDelta");
    UI.updateStatusBar = function(companyUpdate) {
      let updateData;
      let cashDelta;
      let company;
      if (companyUpdate) {
        cashDelta = (updateData = companyUpdate).cashLog.sum(function(entry) {
          return entry.amount;
        });
        if (0 != cashDelta) {
          showHudDelta($("#tagMoney"), cashDelta, 0);
        }
        if (5e3 < Math.abs(
          updateData.cashLog.sum(function(entry) {
            return entry.amount;
          })
        )) {
          Sound.playSoundOnce("cash", 0.2);
        }
        updateData.cashLog.length = 0;
        if (updateData.fansChange) {
          showHudDelta($("#tagFans"), updateData.fansChange, 0);
          updateData.fans += updateData.fansChange;
          updateData.fansChange = 0;
        }
        updateIfChanged(companyUpdate, "cash", updateMoneyDisplay);
        if (null == companyUpdate.tmMonthlyRevenue) {
          companyUpdate.tmMonthlyRevenue = tagMod.queryStatMonth("revenue");
          companyUpdate.tmMonthlyCost = tagMod.queryStatMonth("cost");
        }
        updateIfChanged(companyUpdate, "tmMonthlyRevenue", updateIncomeDisplay);
        updateIfChanged(companyUpdate, "tmMonthlyCost", updateLossDisplay);
        const currentDate = companyUpdate.getCurrentDate();
        if (null == lastValues.date || lastValues.date != tagMod.dateToInt(currentDate)) {
          lastValues.date = tagMod.dateToInt(currentDate);
          const dateText = "Y{0} M{1} W{2}".localize("date display").format(currentDate.year, currentDate.month, currentDate.week);
          $("#tagDate").text(dateText);
        }
        updateIfChanged(companyUpdate, "fans", updateFansDisplay);
        UI.updateGameSpeedIndicator();
        company = companyUpdate;
        trendContainer || (trendContainer = $("#trendContainer"));
        if (company && company.flags.trends) {
          if (trendContainer.trend != company.flags.trends.currentTrend) {
            trendContainer.trend = company.flags.trends.currentTrend;
          }
          if (trendContainer.trend && trendContainer.trend.label) {
            trendContainer.text(trendContainer.trend.label).addClass("statusBar").show();
          } else {
            trendContainer.removeClass("statusBar").hide();
          }
        } else {
          trendContainer.hide();
        }
      }
    };
    GameManager.addTickListener(function() {
      if (null != GameManager.company) {
        const tickCount = Math.floor(4 * GameManager.company.currentWeek) % 4 + 1;
        if (lastValues.nTicks !== tickCount) {
          const ticksContainer = $(".tm-weekly-ticks");
          ticksContainer.empty();
          for (let tickIndex = 0; tickIndex < tickCount; tickIndex++) {
            ticksContainer.append('<div class="tm-weekly-ticks-tick"></div>');
          }
          lastValues.nTicks = tickCount;
        }
      }
    }, true);
  }
  __name(installStatusBar, "installStatusBar");
  function installSalesCards() {
    let salesCards = [];
    const salesTweens = [];
    const salesChartWidth = 207;
    const salesChartHeight = 100;
    const maxSalesBars = 40;
    UI.addSalesCard = function(id, title, currentSalesCash, totalSalesCash, unitsSold, currentSalesRank, salesCashLog, nextSalesCash, unitPrice, nextMaintenance, maintenanceLog, royaltyRate) {
      if (currentSalesCash < totalSalesCash && currentSalesCash > 0 && salesCashLog.length === 0) {
        salesCashLog.push(currentSalesCash);
      }
      if (salesCashLog.length === 1) {
        addFirstSalesBar(
          id,
          title,
          currentSalesRank,
          unitsSold,
          nextSalesCash,
          unitPrice,
          nextMaintenance,
          royaltyRate
        );
      } else if (salesCashLog.length > 1) {
        rebuildSalesCard(id, title, currentSalesRank, unitsSold, salesCashLog, unitPrice, maintenanceLog);
      }
    };
    function createSalesCard(id, title, currentSalesRank, unitsSold) {
      const container = $("#gameSalesContainer");
      const card = $("#gameSalesCardTemplate").clone();
      card.removeAttr("id");
      card.rankElement = card.find(".gameSalesRankLabel");
      card.unitsElement = card.find(".gameSalesUnitsLabel");
      card.find(".gameNameLabel").text(title);
      updateSalesCardLabels(card, currentSalesRank, unitsSold, {
        currentRankText: "",
        currentUnitsText: ""
      });
      container.append(card);
      const canvas = card.find(".gameSalesCardCanvas");
      const stage = new createjs.Stage(canvas[0]);
      stage.canvas.height = salesChartHeight;
      stage.canvas.width = salesChartWidth;
      card.on("click", function(event) {
        UI.salesContainerClick(event, id);
      });
      return {
        id,
        stage,
        card,
        currentSalesRank,
        unitsSold,
        shapes: [],
        maintenanceShapes: []
      };
    }
    __name(createSalesCard, "createSalesCard");
    function addFirstSalesBar(id, title, currentSalesRank, unitsSold, nextSalesCash, unitPrice, nextMaintenance, royaltyRate) {
      const salesCard = createSalesCard(id, title, currentSalesRank, unitsSold);
      const salesShape = createSalesShape(unitPrice != Sales.consoleUnitPrice);
      salesCard.stage.addChild(salesShape);
      salesShape.y = salesChartHeight;
      salesShape.width = salesChartWidth;
      salesCard.shapes = [salesShape];
      salesCards.push(salesCard);
      const weekRemainder = 1 - (GameManager.company.currentWeek - Math.floor(GameManager.company.currentWeek));
      salesTweens.push(
        createjs.Tween.get(salesShape).to({ y: 0, height: salesChartHeight }, 7500 * weekRemainder)
      );
      let projectedUnitsSold = unitsSold;
      if (nextSalesCash) {
        projectedUnitsSold = royaltyRate ? unitsSold + nextSalesCash / royaltyRate / unitPrice : unitsSold + nextSalesCash / unitPrice;
      }
      salesTweens.push(
        createjs.Tween.get(salesCard).wait(500).to({ unitsSold: projectedUnitsSold }, 7500)
      );
      if (nextMaintenance) {
        const maintenanceShape = createSalesShape("maintenance");
        const maintenanceRatio = nextMaintenance / unitPrice / projectedUnitsSold;
        salesCard.stage.addChild(maintenanceShape);
        maintenanceShape.y = salesChartHeight;
        maintenanceShape.width = salesChartWidth;
        salesCard.maintenanceShapes = [maintenanceShape];
        salesTweens.push(
          createjs.Tween.get(maintenanceShape).to(
            {
              y: salesChartHeight - salesChartHeight * maintenanceRatio,
              height: salesChartHeight * maintenanceRatio
            },
            7500
          )
        );
      }
    }
    __name(addFirstSalesBar, "addFirstSalesBar");
    function rebuildSalesCard(id, title, currentSalesRank, unitsSold, salesCashLog, unitPrice, maintenanceLog) {
      trimInitialSalesLog(salesCashLog, maintenanceLog);
      const salesCard = createSalesCard(id, title, currentSalesRank, unitsSold);
      const maxSalesCash = salesCashLog.max(function(value) {
        return value;
      }) || 1;
      const barCount = salesCashLog.length;
      const salesShapes = [];
      for (let index = 0; index < barCount; index++) {
        let salesShape = createSalesShape(unitPrice != Sales.consoleUnitPrice);
        let salesHeight = salesChartHeight * (salesCashLog[index] / maxSalesCash);
        configureSalesBar(salesShape, index, barCount, salesHeight);
        salesShapes.push(salesShape);
        if (maintenanceLog) {
          let maintenanceShape = createSalesShape("maintenance");
          let maintenanceHeight = salesChartHeight * (maintenanceLog[index] / unitPrice / maxSalesCash);
          configureSalesBar(maintenanceShape, index, barCount, maintenanceHeight);
          salesCard.maintenanceShapes.push(maintenanceShape);
          addLayeredSalesBars(
            salesCard.stage,
            salesShape,
            maintenanceShape,
            salesCashLog[index],
            maintenanceLog[index]
          );
        } else {
          salesCard.stage.addChild(salesShape);
        }
      }
      salesCard.stage.update();
      salesCard.shapes = salesShapes;
      salesCards.push(salesCard);
    }
    __name(rebuildSalesCard, "rebuildSalesCard");
    function trimInitialSalesLog(salesCashLog, maintenanceLog) {
      if (salesCashLog.length < maxSalesBars) return;
      salesCashLog.splice(0, 1);
      if (maintenanceLog) {
        maintenanceLog.splice(0, 1);
      }
    }
    __name(trimInitialSalesLog, "trimInitialSalesLog");
    function createSalesShape(type) {
      const shape = new createjs.Shape();
      shape.alpha = 1;
      shape.x = 0;
      const graphics = shape.graphics;
      if (type === "maintenance") {
        graphics.beginLinearGradientFill(["#e74c3c", "#ab3226"], [0, 1], 0, 0, 0, 90);
      } else if (type) {
        graphics.beginLinearGradientFill(["#57d68d", "#27ae60"], [0, 1], 0, 0, 0, 90);
      } else {
        graphics.beginLinearGradientFill(["#1abc9c", "#5cace2"], [0, 1], 0, 0, 0, 90);
      }
      graphics.drawRect(0, 0, salesChartWidth, salesChartHeight);
      graphics.closePath();
      return shape;
    }
    __name(createSalesShape, "createSalesShape");
    function configureSalesBar(shape, index, barCount, barHeight) {
      shape.scaleX = 1 / barCount - 0.01;
      shape.x = salesChartWidth / barCount * index;
      shape.y = salesChartHeight - barHeight;
      shape.scaleY = barHeight / salesChartHeight;
    }
    __name(configureSalesBar, "configureSalesBar");
    function addLayeredSalesBars(stage, salesShape, maintenanceShape, salesValue, maintenanceValue) {
      if (salesValue > maintenanceValue) {
        stage.addChild(salesShape);
        stage.addChild(maintenanceShape);
      } else {
        stage.addChild(maintenanceShape);
        stage.addChild(salesShape);
      }
    }
    __name(addLayeredSalesBars, "addLayeredSalesBars");
    function updateSalesCardLabels(card, currentSalesRank, unitsSold, cachedText) {
      let rankText = "";
      if (currentSalesRank > 0) {
        rankText = "Rank: ".localize() + currentSalesRank;
      }
      const unitsText = "Units: ".localize() + UI.getShortNumberString(Math.floor(unitsSold));
      if (cachedText.currentRankText != rankText) {
        card.rankElement.text(rankText);
        cachedText.currentRankText = rankText;
      }
      if (cachedText.currentUnitsText != unitsText) {
        card.unitsElement.text(unitsText);
        cachedText.currentUnitsText = unitsText;
      }
    }
    __name(updateSalesCardLabels, "updateSalesCardLabels");
    UI.updateSalesCard = function(id, unitsSold, nextSalesCash, salesCashLog, unitPrice, currentSalesRank, nextMaintenance, maintenanceLog, royaltyRate) {
      if (nextSalesCash === void 0) {
        nextSalesCash = 0;
      }
      const salesCard = salesCards.first(function(card) {
        return card.id === id;
      });
      if (!salesCard) return;
      salesCard.currentSalesRank = currentSalesRank;
      trimUpdatedSalesLog(salesCard, salesCashLog, maintenanceLog);
      const stage = salesCard.stage;
      const maxSalesCash = salesCashLog.max(function(value) {
        return value;
      }) || 1;
      const barCount = salesCashLog.length;
      const barWidth = salesChartWidth / barCount;
      const isGameSales = unitPrice != Sales.consoleUnitPrice;
      const barScaleX = 1 / barCount - 0.01;
      for (let index = 0; index < salesCard.shapes.length; index++) {
        let salesHeight = salesChartHeight * (salesCashLog[index] / maxSalesCash);
        salesTweens.push(
          createjs.Tween.get(salesCard.shapes[index]).to(
            {
              scaleX: barScaleX,
              x: salesChartWidth / barCount * index,
              y: salesChartHeight - salesHeight,
              scaleY: salesHeight / salesChartHeight
            },
            500
          )
        );
      }
      const newSalesShape = createSalesShape(isGameSales);
      newSalesShape.y = salesChartHeight;
      newSalesShape.x = salesChartWidth - barWidth;
      newSalesShape.scaleX = barScaleX;
      salesCard.shapes.push(newSalesShape);
      const newSalesHeight = salesChartHeight * (salesCashLog.last() / maxSalesCash);
      salesTweens.push(
        createjs.Tween.get(newSalesShape).wait(500).to(
          {
            y: salesChartHeight - newSalesHeight,
            scaleY: newSalesHeight / salesChartHeight
          },
          7500
        )
      );
      royaltyRate || (royaltyRate = 1);
      salesTweens.push(
        createjs.Tween.get(salesCard).wait(500).to(
          {
            unitsSold: unitsSold + nextSalesCash / royaltyRate / unitPrice
          },
          7500
        )
      );
      if (maintenanceLog) {
        updateMaintenanceSalesBars(salesCard, maintenanceLog, maxSalesCash, barCount, barScaleX);
        addNewMaintenanceSalesBar(
          stage,
          salesCard,
          newSalesShape,
          salesCashLog,
          maintenanceLog,
          maxSalesCash,
          barWidth,
          barScaleX
        );
      } else {
        stage.addChild(newSalesShape);
      }
    };
    function trimUpdatedSalesLog(salesCard, salesCashLog, maintenanceLog) {
      if (salesCashLog.length < maxSalesBars) return;
      salesCard.stage.removeChild(salesCard.shapes[0]);
      salesCard.shapes.remove(salesCard.shapes[0]);
      salesCashLog.splice(0, 1);
      if (maintenanceLog) {
        salesCard.stage.removeChild(salesCard.maintenanceShapes[0]);
        salesCard.maintenanceShapes.remove(salesCard.maintenanceShapes[0]);
        maintenanceLog.splice(0, 1);
      }
    }
    __name(trimUpdatedSalesLog, "trimUpdatedSalesLog");
    function updateMaintenanceSalesBars(salesCard, maintenanceLog, maxSalesCash, barCount, barScaleX) {
      for (let index = 0; index < salesCard.maintenanceShapes.length; index++) {
        let maintenanceHeight = salesChartHeight * (maintenanceLog[index] / maxSalesCash);
        salesTweens.push(
          createjs.Tween.get(salesCard.maintenanceShapes[index]).to(
            {
              scaleX: barScaleX,
              x: salesChartWidth / barCount * index,
              y: salesChartHeight - maintenanceHeight,
              scaleY: maintenanceHeight / salesChartHeight
            },
            500
          )
        );
      }
    }
    __name(updateMaintenanceSalesBars, "updateMaintenanceSalesBars");
    function addNewMaintenanceSalesBar(stage, salesCard, newSalesShape, salesCashLog, maintenanceLog, maxSalesCash, barWidth, barScaleX) {
      const maintenanceShape = createSalesShape("maintenance");
      maintenanceShape.y = salesChartHeight;
      maintenanceShape.x = salesChartWidth - barWidth;
      maintenanceShape.scaleX = barScaleX;
      addLayeredSalesBars(
        stage,
        newSalesShape,
        maintenanceShape,
        salesCashLog.last(),
        maintenanceLog.last()
      );
      salesCard.maintenanceShapes.push(maintenanceShape);
      const maintenanceHeight = salesChartHeight * (maintenanceLog.last() / maxSalesCash);
      salesTweens.push(
        createjs.Tween.get(maintenanceShape).wait(500).to(
          {
            y: salesChartHeight - maintenanceHeight,
            scaleY: maintenanceHeight / salesChartHeight
          },
          7500
        )
      );
    }
    __name(addNewMaintenanceSalesBar, "addNewMaintenanceSalesBar");
    UI.clearSalesCards = function() {
      salesCards.forEach((card) => {
        UI.removeSalesCard(card.id, false);
      });
      $("#gameSalesContainer").empty();
      salesCards = [];
    };
    UI.removeSalesCard = function(id, animate) {
      const salesCard = salesCards.first(function(card) {
        return card.id === id;
      });
      if (salesCard) {
        salesCard.card.off("click");
        salesCard.card.slideUp("slow", function() {
          $(this).remove();
        });
        salesCards.remove(salesCard);
      }
    };
    GameManager.addTickListener(function(delta, isPaused) {
      let index;
      if (!salesTweens || salesTweens.length === 0 || isPaused) return;
      for (index = 0; index < salesTweens.length; index++) {
        salesTweens[index].tick(delta, false);
      }
      for (index = 0; index < salesCards.length; index++) {
        salesCards[index].stage.update();
        updateSalesCardLabels(
          salesCards[index].card,
          salesCards[index].currentSalesRank,
          salesCards[index].unitsSold,
          salesCards[index]
        );
      }
    }, true);
    const enhancedSalesCards = [];
    function getEnhancedSalesCard(id) {
      const card = enhancedSalesCards.find((item) => {
        return item.id == id;
      });
      return card ? card.$card : null;
    }
    __name(getEnhancedSalesCard, "getEnhancedSalesCard");
    function getGameOrConsoleById(id) {
      let product = GameManager.company.gameLog.find((game) => {
        return game.id == id;
      });
      if (product == null) {
        product = GameManager.company.licencedPlatforms.find((platform) => {
          return platform.isCustom === true && platform.id == id;
        });
      }
      return product;
    }
    __name(getGameOrConsoleById, "getGameOrConsoleById");
    function clearEnhancedSalesCardInterval(id) {
      const card = enhancedSalesCards.find((item) => {
        return item.id == id;
      });
      if (card != null) {
        clearInterval(card.updateInterval);
      }
    }
    __name(clearEnhancedSalesCardInterval, "clearEnhancedSalesCardInterval");
    function refreshEnhancedSalesCard(id) {
      const product = getGameOrConsoleById(id);
      const card = getEnhancedSalesCard(id);
      if (product == null || card == null) {
        clearEnhancedSalesCardInterval(id);
        return;
      }
      const revenue = product.revenue || product.currentSalesCash || 0;
      const costs = product.costs || tagMod.getConsoleCost(product) || 0;
      const profit = revenue - costs;
      if (product.reviews != null) {
        const averageScore = product.reviews.average(function(review) {
          return review.score;
        });
        card.find(".tm-sales-card-rating .tagReviewRatingNum").text(averageScore);
        applyReviewCircle(card.find(".tm-sales-card-rating .tagReviewAverageScore"), averageScore, true);
      } else {
        card.find(".tm-sales-card-rating").html('<img src="' + product.iconUri + '" />');
      }
      if (product.topic != null) {
        card.find(".tm-sales-card-subtitle").text(tagMod.getGameTopicGenreString(product));
      } else {
        card.find(".tm-sales-card-subtitle").text(tagMod.getConsoleGenerationString(product));
      }
      card.find(".tm-sales-card-item-profit .tm-sales-card-item-value").html(tmPrettyCashHtml(profit));
      card.find(".tm-sales-card-item-revenue .tm-sales-card-item-value").html(tmPrettyCash(revenue));
      card.find(".tm-sales-card-item-cost .tm-sales-card-item-value").html(tmPrettyCashHtml(costs, true));
      if (product.fansChanged != null) {
        card.find(".tm-sales-card-item-fans").show();
        card.find(".tm-sales-card-item-fans .tm-sales-card-item-value").html(tmPrettyDeltaHtml(product.fansChanged));
      } else {
        card.find(".tm-sales-card-item-fans").hide();
      }
      if (product.hypePoints != null) {
        card.find(".tm-sales-card-item-hype").show();
        card.find(".tm-sales-card-item-hype .tm-sales-card-item-value").html('<span class="yellow">' + tmPrettyDelta(Math.floor(product.hypePoints)) + "</span>");
      } else {
        card.find(".tm-sales-card-item-hype").hide();
      }
      refreshGenerateReportButton(id);
    }
    __name(refreshEnhancedSalesCard, "refreshEnhancedSalesCard");
    function refreshGenerateReportButton(id) {
      const product = getGameOrConsoleById(id);
      if (product != null) {
        const card = getEnhancedSalesCard(id);
        const hasAvailableStaff = GameManager.company.staff.find(tagMod.staffAvailableToWork) != null;
        const reportButton = card.find(".btn-generate-report");
        if (product.canDoPostMortem != null && product.canDoPostMortem()) {
          if (hasAvailableStaff) {
            reportButton.removeClass("disabledButton");
          } else if (!reportButton.hasClass("disabledButton")) {
            reportButton.addClass("disabledButton");
          }
        } else {
          reportButton.remove();
        }
      } else {
        clearEnhancedSalesCardInterval(id);
      }
    }
    __name(refreshGenerateReportButton, "refreshGenerateReportButton");
    const baseAddSalesCard = UI.addSalesCard;
    const baseUpdateSalesCard = UI.updateSalesCard;
    const baseRemoveSalesCard = UI.removeSalesCard;
    UI.addSalesCard = function() {
      baseAddSalesCard.apply(UI, arguments);
      const id = arguments[0];
      const salesCashLog = arguments[6];
      if (salesCashLog.length === 0) return;
      const cards = $("#gameSalesContainer .gameSalesCard");
      if (cards.length === 0) return;
      const card = cards.slice(cards.length - 1);
      removeEnhancedSalesCard(id);
      enhancedSalesCards.push({
        id,
        $card: card,
        updateInterval: setInterval(function() {
          refreshGenerateReportButton(id);
        }, 1e3)
      });
      card.find(".gameNameLabel").before(
        '<div class="tm-sales-card-rating"><div class="tagReviewAverageScore"><div class="tagReviewCircleOuter"><div class="tagReviewRatingTrack"><div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div></div></div></div></div>'
      ).after('<div class="tm-sales-card-subtitle"></div>');
      card.append(createSalesCardItem("profit", "Profit".localize()));
      card.append(createSalesCardItem("revenue", "Revenue".localize()));
      card.append(createSalesCardItem("cost", "Cost to Make".localize()));
      card.append(createSalesCardItem("fans", "Fans Gained".localize()));
      card.append(createSalesCardItem("hype", "Hype".localize()));
      card.append(
        '<div class="tm-sales-card-actions"><button type="button" class="btn-tm-action btn-tm-action-primary btn-generate-report tag-glyph-action tag-glyph-report" data-id="' + id + '">{0}</button></div>'.format("Generate Report".localize())
      );
      const product = getGameOrConsoleById(id);
      if (product != null && product.developmentCosts != null) {
        product._tmIsConsole = true;
        card.addClass("tm-sales-card-console");
        $(".hwCard .projectStatusContainer").after(card);
      }
      card.on(
        "click",
        ".gameNameLabel, .tm-sales-card-rating, .tm-sales-card-subtitle",
        function(event) {
          event.stopPropagation();
          card.toggleClass("tm-closed");
        }
      );
      refreshEnhancedSalesCard(id);
    };
    function createSalesCardItem(type, label) {
      return '<div class="tm-sales-card-item tm-sales-card-item-' + type + '"><div class="tm-sales-card-item-label">' + label + ':</div><div class="tm-sales-card-item-value"></div></div>';
    }
    __name(createSalesCardItem, "createSalesCardItem");
    UI.updateSalesCard = function() {
      baseUpdateSalesCard.apply(UI, arguments);
      refreshEnhancedSalesCard(arguments[0]);
    };
    UI.removeSalesCard = function() {
      const id = arguments[0];
      baseRemoveSalesCard.apply(UI, arguments);
      removeEnhancedSalesCard(id);
    };
    function removeEnhancedSalesCard(id) {
      for (let index = 0; index < enhancedSalesCards.length; index++) {
        if (enhancedSalesCards[index].id == id) {
          clearInterval(enhancedSalesCards[index].updateInterval);
          enhancedSalesCards.splice(index, 1);
          break;
        }
      }
    }
    __name(removeEnhancedSalesCard, "removeEnhancedSalesCard");
    $("body").on("click", ".btn-generate-report", function(event) {
      const button = $(event.currentTarget);
      if (GameManager.company.staff.find(tagMod.staffAvailableToWork) == null) {
        button.addClass("disabledButton");
      }
      if (button.hasClass("disabledButton")) return;
      const product = getGameOrConsoleById(button.data("id"));
      if (product == null) return;
      $("#gameHistoryDialog").dialog("close");
      Sound.click();
      startGameReport(product, function() {
        button.remove();
      });
    });
    function startGameReport(game, callback) {
      function selectStaff(staffMember) {
        GameManager.flags.selectedGameId = game.id;
        GameManager.uiSettings.selectedChar = staffMember.id;
        staffMember.flags.postMortemGameId = game.id;
        const training = Training.postMortem;
        training.duration = training.baseDuration * General.getGameSizeDurationFactor(game.gameSize);
        GameManager.research(training, "training");
        GameManager.resume(true);
        callback && callback();
      }
      __name(selectStaff, "selectStaff");
      if (GameManager.company.staff.length == 1) {
        selectStaff(GameManager.company.staff[0]);
      } else {
        UI.showStaffList({
          title: "Select Staff".localize(),
          acceptCallback: selectStaff,
          acceptLabel: "Select".localize(),
          staffAvailable: tagMod.staffAvailableToWork
        });
      }
    }
    __name(startGameReport, "startGameReport");
    tagMod.patch(
      UI,
      "salesContainerClick",
      function(event, id) {
        event.screenX = event.clientX;
        event.screenY = event.clientY;
      },
      function() {
      }
    );
  }
  __name(installSalesCards, "installSalesCards");
  function installProjectCards() {
    tagMod.patch(VisualsManager, "updateProjectStatusCards", function() {
      const projectIcon = $(".rndCard").find(".projectIcon");
      let iconSrc = projectIcon.attr("src");
      iconSrc = iconSrc.substr(iconSrc.lastIndexOf("/") + 1);
      projectIcon.attr("src", MOD_DIR + "Img/RnD/" + iconSrc);
    });
    let maintenanceCards = [];
    const maintenanceChartWidth = 207;
    const maintenanceTweens = [];
    UI.addMaintenanceCard = function(consoleData) {
      if (1 <= consoleData.maintenanceLog.length) {
        if (1 === consoleData.maintenanceLog.length) {
          addFirstMaintenanceCard(consoleData);
        } else {
          rebuildMaintenanceCard(consoleData);
        }
      }
      $(".hwCard").append($("#consoleMaintenanceContainer"));
    };
    function createMaintenanceDividerLine(lineType) {
      const lineShape = new createjs.Shape();
      lineShape.alpha = 1;
      lineShape.x = 8;
      const lineGraphics = lineShape.graphics;
      if (0 == lineType) {
        lineGraphics.beginFill(createjs.Graphics.getRGB(247, 148, 29, 1));
      } else {
        lineGraphics.beginFill(createjs.Graphics.getRGB(231, 76, 60, 1));
      }
      lineGraphics.drawRect(0, 0, maintenanceChartWidth, 0.5);
      lineGraphics.closePath();
      return lineShape;
    }
    __name(createMaintenanceDividerLine, "createMaintenanceDividerLine");
    function createMaintenanceCard(consoleData) {
      const container = $("#consoleMaintenanceContainer");
      const card = $("#consoleMainCardTemplate").clone();
      card.clickExcl(function() {
        VisualsManager.scrollToZone(0, true);
      });
      card.removeAttr("id");
      card.title = card.find(".title");
      card.points = card.find(".points");
      card.append('<div class="tm-maintenance-card-status"></div>');
      card.status = card.find(".tm-maintenance-card-status");
      updateMaintenanceCardTitle(card, consoleData.name);
      updateMaintenanceBacklogPoints(card, consoleData.maintenancePoints);
      container.append(card);
      const canvas = card.find(".consoleMainCardGroupCanvas");
      const stage = new createjs.Stage(canvas[0]);
      stage.canvas.height = 105;
      stage.canvas.width = 223;
      return {
        id: consoleData.id,
        stage,
        card,
        console: consoleData
      };
    }
    __name(createMaintenanceCard, "createMaintenanceCard");
    function createMaintenanceBarShape(isMaintenance) {
      const barShape = new createjs.Shape();
      barShape.alpha = 1;
      barShape.x = 8;
      const barGraphics = barShape.graphics;
      if (isMaintenance) {
        barGraphics.beginLinearGradientFill(["#e74c3c", "#ab3226"], [0, 1], 0, 0, 0, 90);
      } else {
        barGraphics.beginLinearGradientFill(["#1abc9c", "#5cace2"], [0, 1], 0, 0, 0, 90);
      }
      barGraphics.drawRect(0, 0, maintenanceChartWidth, 95);
      barGraphics.closePath();
      return barShape;
    }
    __name(createMaintenanceBarShape, "createMaintenanceBarShape");
    function addFirstMaintenanceCard(consoleData) {
      const maintenanceCard = createMaintenanceCard(consoleData);
      let maintenanceBar = createMaintenanceBarShape(true);
      maintenanceCard.stage.addChild(maintenanceBar);
      maintenanceBar.x = 8;
      maintenanceBar.y = 100;
      maintenanceBar.width = maintenanceChartWidth;
      maintenanceBar.scaleY = 0;
      const maintenanceBarHeight = consoleData.maintenanceLog[0] / 99 * 95;
      maintenanceTweens.push(
        createjs.Tween.get(maintenanceBar).to(
          { y: 100 - maintenanceBarHeight, scaleY: maintenanceBarHeight / 95 },
          300
        )
      );
      maintenanceCard.shapes = [maintenanceBar];
      maintenanceBar = createMaintenanceBarShape(false);
      maintenanceCard.stage.addChild(maintenanceBar);
      maintenanceBar.x = 8;
      maintenanceBar.y = 100;
      maintenanceBar.scaleY = 0;
      maintenanceBar.width = maintenanceChartWidth;
      maintenanceCard.repairShapes = [maintenanceBar];
      const warningLine = createMaintenanceDividerLine(0);
      const criticalLine = createMaintenanceDividerLine(1);
      maintenanceCard.lines = [warningLine, criticalLine];
      updateMaintenanceThresholdLines(maintenanceCard);
      maintenanceCard.stage.addChild(warningLine);
      maintenanceCard.stage.addChild(criticalLine);
      const progressBar = new ProgressBarVisual();
      progressBar.alpha = 1;
      progressBar.progress = 0.5;
      progressBar.width = 20;
      progressBar.height = 65;
      progressBar.x = 10;
      progressBar.y = 33;
      progressBar.isHorizontal = false;
      maintenanceCard.progressBar = progressBar;
      maintenanceCards.push(maintenanceCard);
      if (!consoleData.repairPointsLog) {
        consoleData.repairPointsLog = [0];
      }
    }
    __name(addFirstMaintenanceCard, "addFirstMaintenanceCard");
    function updateMaintenanceCardTitle(card, consoleName, unusedArg) {
      const titleWidth = UI.getMeasuredWidth(consoleName, 14);
      const fontSize = Math.min(180 / titleWidth * 14, 14);
      card.title.css("font-size", fontSize + "pt");
      card.title.text(consoleName);
    }
    __name(updateMaintenanceCardTitle, "updateMaintenanceCardTitle");
    function updateMaintenanceBacklogPoints(card, maintenancePoints) {
      card.points.html(
        "Backlog: {0}".localize().format('<span class="tm-maintenance-card-points-val">' + maintenancePoints + "</span>")
      );
    }
    __name(updateMaintenanceBacklogPoints, "updateMaintenanceBacklogPoints");
    function updateMaintenanceThresholdLines(maintenanceCard) {
      maintenanceCard.stage.removeChild(maintenanceCard.lines[0]);
      maintenanceCard.stage.removeChild(maintenanceCard.lines[1]);
      const maxMaintenance = Math.max(
        99,
        maintenanceCard.console.maintenanceLog.max(function(value) {
          return value;
        })
      );
      maintenanceCard.lines[0].y = 100 - 66 / maxMaintenance * 95;
      maintenanceCard.lines[1].y = 100 - 99 / maxMaintenance * 95;
      maintenanceCard.stage.addChild(maintenanceCard.lines[0]);
      maintenanceCard.stage.addChild(maintenanceCard.lines[1]);
    }
    __name(updateMaintenanceThresholdLines, "updateMaintenanceThresholdLines");
    function updateMaintenanceStatusLabel(maintenanceCard) {
      const satisfaction = maintenanceCard.console.satisFaction.clamp(0, 1);
      let statusText = "Good".localize();
      let statusClass = "green";
      if (satisfaction <= 0.33) {
        statusText = "Bad".localize();
        statusClass = "red";
      } else if (satisfaction <= 0.66) {
        statusText = "Okay".localize();
        statusClass = "orange";
      }
      maintenanceCard.card.status.html(
        "Status: {0}".localize().format(
          '<span class="tm-maintenance-card-status-val ' + statusClass + '">' + statusText + "</span>"
        )
      );
    }
    __name(updateMaintenanceStatusLabel, "updateMaintenanceStatusLabel");
    function rebuildMaintenanceCard(consoleData) {
      const maintenanceCard = createMaintenanceCard(consoleData);
      const progressBar = new ProgressBarVisual();
      progressBar.alpha = 1;
      progressBar.progress = consoleData.satisFaction.clamp(0, 1);
      updateMaintenanceStatusLabel(maintenanceCard);
      progressBar.color = createjs.Graphics.getHSL(80 * consoleData.satisFaction.clamp(0, 1), 100, 50);
      progressBar.width = 20;
      progressBar.height = 65;
      progressBar.x = 10;
      progressBar.y = 33;
      progressBar.isHorizontal = false;
      maintenanceCard.progressBar = progressBar;
      const maxMaintenance = Math.max(
        99,
        consoleData.maintenanceLog.max(function(value) {
          return value;
        })
      );
      const barCount = consoleData.maintenanceLog.length;
      const maintenanceShapes = [];
      maintenanceCard.maintenanceShapes = [];
      maintenanceCard.repairShapes = [];
      for (let barIndex = 0; barIndex < barCount; barIndex++) {
        let maintenanceBar = createMaintenanceBarShape(true);
        maintenanceBar.scaleX = 1 / barCount;
        maintenanceBar.x = 8 + maintenanceChartWidth / barCount * barIndex;
        let barHeight = consoleData.maintenanceLog[barIndex] / maxMaintenance * 95;
        maintenanceBar.y = 100 - barHeight;
        maintenanceBar.scaleY = barHeight / 95;
        maintenanceShapes.push(maintenanceBar);
        let repairBar = createMaintenanceBarShape(false);
        repairBar.scaleX = 1 / barCount;
        repairBar.x = 8 + maintenanceChartWidth / barCount * barIndex;
        barHeight = consoleData.repairPointsLog[barIndex] / maxMaintenance * 95;
        repairBar.y = 100 - barHeight;
        repairBar.scaleY = barHeight / 95;
        maintenanceCard.repairShapes.push(repairBar);
        maintenanceCard.stage.addChild(maintenanceBar);
        maintenanceCard.stage.addChild(repairBar);
      }
      const warningLine = createMaintenanceDividerLine(0);
      const criticalLine = createMaintenanceDividerLine(1);
      maintenanceCard.lines = [warningLine, criticalLine];
      updateMaintenanceThresholdLines(maintenanceCard);
      maintenanceCard.stage.update();
      maintenanceCard.shapes = maintenanceShapes;
      maintenanceCards.push(maintenanceCard);
    }
    __name(rebuildMaintenanceCard, "rebuildMaintenanceCard");
    UI.updateMaintenanceCard = function(consoleData) {
      let shapeIndex, loopIndex, barHeight, barScaleX;
      let maintenanceCard = maintenanceCards.first(function(card) {
        return card.id === consoleData.id;
      });
      if (!maintenanceCard) {
        UI.addMaintenanceCard(consoleData);
        maintenanceCard = maintenanceCards.first(function(card) {
          return card.id === consoleData.id;
        });
      }
      const cardElement = maintenanceCard.card;
      updateMaintenanceBacklogPoints(cardElement, consoleData.maintenancePoints);
      if (maintenanceCard && maintenanceCard.shapes.length < consoleData.maintenanceLog.length) {
        let newRepairBar;
        const stage = maintenanceCard.stage;
        const maxMaintenance = Math.max(
          99,
          consoleData.maintenanceLog.max(function(value) {
            return value;
          })
        );
        let barCount = consoleData.maintenanceLog.length;
        const barWidth = maintenanceChartWidth / barCount;
        if (30 <= consoleData.maintenanceLog.length) {
          maintenanceCard.stage.removeChild(maintenanceCard.shapes[0]);
          maintenanceCard.shapes.remove(maintenanceCard.shapes[0]);
          consoleData.maintenanceLog.splice(0, 1);
          maintenanceCard.stage.removeChild(maintenanceCard.repairShapes[0]);
          maintenanceCard.repairShapes.remove(maintenanceCard.repairShapes[0]);
          consoleData.repairPointsLog.splice(0, 1);
          barCount--;
        }
        if (consoleData.repairPointsLog.length < consoleData.maintenanceLog.length) {
          consoleData.repairPointsLog.push(0);
          consoleData.repairPoints = 0;
          newRepairBar = createMaintenanceBarShape(false);
          newRepairBar.y = 100;
          newRepairBar.x = 215 - barWidth;
          newRepairBar.scaleX = 1 / barCount;
          newRepairBar.scaleY = 0;
          maintenanceCard.repairShapes.push(newRepairBar);
        }
        for (shapeIndex = maintenanceCard.shapes.length, loopIndex = 0; loopIndex < shapeIndex; loopIndex++) {
          barHeight = consoleData.maintenanceLog[loopIndex] / maxMaintenance * 95;
          barScaleX = 1 / barCount;
          maintenanceTweens.push(
            createjs.Tween.get(maintenanceCard.shapes[loopIndex]).to(
              {
                scaleX: barScaleX,
                x: 8 + maintenanceChartWidth / barCount * loopIndex,
                y: 100 - barHeight,
                scaleY: barHeight / 95
              },
              500
            )
          );
        }
        const newMaintenanceBar = createMaintenanceBarShape(true);
        newMaintenanceBar.y = 100;
        newMaintenanceBar.x = 215 - barWidth;
        newMaintenanceBar.scaleX = 1 / barCount;
        newMaintenanceBar.scaleY = 0;
        maintenanceCard.shapes.push(newMaintenanceBar);
        barHeight = consoleData.maintenanceLog.last() / maxMaintenance * 95;
        maintenanceTweens.push(
          createjs.Tween.get(newMaintenanceBar).wait(500).to({ y: 100 - barHeight, scaleY: barHeight / 95 }, 300)
        );
        for (loopIndex = 0; loopIndex < maintenanceCard.repairShapes.length; loopIndex++) {
          barHeight = consoleData.repairPointsLog[loopIndex] / maxMaintenance * 95;
          barScaleX = 1 / barCount;
          maintenanceTweens.push(
            createjs.Tween.get(maintenanceCard.repairShapes[loopIndex]).to(
              {
                scaleX: barScaleX,
                x: 8 + maintenanceChartWidth / barCount * loopIndex,
                y: 100 - barHeight,
                scaleY: barHeight / 95
              },
              500
            )
          );
        }
        stage.addChild(newMaintenanceBar);
        if (newRepairBar) {
          stage.addChild(newRepairBar);
        }
        updateMaintenanceThresholdLines(maintenanceCard);
      }
    };
    UI.updateRepairPoints = function(consoleData) {
      const maintenanceCard = maintenanceCards.first(function(card) {
        return card.id === consoleData.id;
      });
      if (maintenanceCard) {
        const maxMaintenance = Math.max(
          99,
          consoleData.maintenanceLog.max(function(value) {
            return value;
          })
        );
        consoleData.repairPointsLog[consoleData.repairPointsLog.length - 1] = consoleData.repairPoints;
        const repairBarHeight = consoleData.repairPointsLog.last() / maxMaintenance * 95;
        const lastRepairBar = maintenanceCard.repairShapes.last();
        lastRepairBar.y = 100 - repairBarHeight;
        lastRepairBar.scaleY = repairBarHeight / 95;
        updateMaintenanceBacklogPoints(maintenanceCard.card, consoleData.maintenancePoints);
      }
    };
    UI.clearMaintenanceCards = function() {
      maintenanceCards.forEach((card) => {
        UI.removeMaintenanceCard(card.id, false);
      });
      $("#consoleMaintenanceContainer").empty();
      maintenanceCards = [];
    };
    UI.removeMaintenanceCard = function(consoleData, animate) {
      const maintenanceCard = maintenanceCards.first(function(card) {
        return card.id === consoleData.id;
      });
      if (maintenanceCard) {
        maintenanceCard.card.remove();
        maintenanceCards.remove(maintenanceCard);
      }
    };
    function updateConsoleSatisfaction(consoleData, delta) {
      const maintenanceCard = maintenanceCards.first(function(card) {
        return card.id === consoleData.id;
      });
      if (!consoleData.satisFaction) {
        consoleData.satisFaction = 1;
      }
      if (consoleData.maintenancePoints < 33) {
        consoleData.satisFaction += 0.04 * delta / 500;
      } else if (consoleData.maintenancePoints < 66) {
        consoleData.satisFaction += 0.02 * delta / 500;
      } else if (99 < consoleData.maintenancePoints) {
        consoleData.satisFaction -= 0.02 * delta / 350;
      } else if (122 < consoleData.maintenancePoints) {
        consoleData.satisFaction -= 0.04 * delta / 350;
      }
      consoleData.satisFaction = consoleData.satisFaction.clamp(-0.3, 1.3);
      maintenanceCard.progressBar.progress = consoleData.satisFaction.clamp(0, 1);
      maintenanceCard.progressBar.color = createjs.Graphics.getHSL(
        80 * consoleData.satisFaction.clamp(0, 1),
        100,
        50
      );
    }
    __name(updateConsoleSatisfaction, "updateConsoleSatisfaction");
    GameManager.addTickListener(function(delta, isPaused) {
      let tweenIndex;
      if (!isPaused && maintenanceTweens && 0 < maintenanceTweens.length && !isPaused) {
        for (tweenIndex = 0; tweenIndex < maintenanceTweens.length; tweenIndex++) {
          let tween = maintenanceTweens[tweenIndex];
          tween._target;
          tween.tick(delta, false);
        }
        for (tweenIndex = 0; tweenIndex < maintenanceCards.length; tweenIndex++) {
          updateConsoleSatisfaction(maintenanceCards[tweenIndex].console, delta);
          maintenanceCards[tweenIndex].stage.update();
          updateMaintenanceStatusLabel(maintenanceCards[tweenIndex]);
        }
      }
    }, true);
  }
  __name(installProjectCards, "installProjectCards");
  function installHud() {
    installCanvasHud();
    installStatusBar();
    installSalesCards();
    installProjectCards();
  }
  __name(installHud, "installHud");

  // src/presentation/tag/notifications.js
  function installNotifications() {
    function decorateSidebarNotification(notification) {
      const notificationItem = $(
        ".sidebarNotificationItem[gdt-notification-id='" + notification.id + "']"
      );
      if (notificationItem.find(".tm-notification-icon").length || !notificationItem.find("img").length)
        return;
      notificationItem.find("img").wrap('<div class="tm-notification-icon"></div>');
      const iconWrapper = notificationItem.find(".tm-notification-icon");
      const iconImage = iconWrapper.find("img");
      const isTopicIcon = iconImage.attr("src").indexOf("Img/topics-sq/") != -1;
      const isPlatformIcon = iconImage.attr("src").indexOf("/images/platforms/") != -1;
      if (isTopicIcon) {
        iconWrapper.addClass("tm-notification-icon-fullbleed");
      } else if (isPlatformIcon) {
        iconWrapper.addClass("tm-notification-icon-platform");
      } else {
        let iconFile = iconImage.attr("src");
        iconFile = iconFile.substr(iconFile.lastIndexOf("/") + 1);
        let iconClass = null;
        switch (iconFile) {
          case "icon_notification_game_report.svg":
          case "icon_notification_research.svg":
          case "icon_notification_training.svg":
            iconClass = "research";
            break;
          case "icon_notification_award.svg":
            iconClass = "achievements";
            break;
          case "icon_notification_bancruptcy.svg":
          case "icon_notification_illegal.svg":
          case "icon_notification_new_money_penalty.svg":
            iconClass = "bad";
            break;
          case "icon_notification_new_money.svg":
          case "icon_notification_new_office.svg":
          case "icon_notification_unlock.svg":
            iconClass = "good";
            break;
          case "icon_notification_convention.svg":
          case "icon_notification_platform_release.svg":
          case "icon_notification_reviews.svg":
            iconClass = "events";
            break;
          case "icon_notification_thank_you.svg":
            iconClass = "ghg";
            break;
          case "tag-workstation-cpu.svg":
            iconClass = "workstation";
            break;
          case "tag-workstation-warning.svg":
            iconClass = "hardware-warning";
            break;
        }
        if (iconClass != null) {
          iconWrapper.addClass("tm-notification-icon-" + iconClass);
        }
      }
    }
    __name(decorateSidebarNotification, "decorateSidebarNotification");
    Notification.prototype.getNotificationPreviewImage = function() {
      function mapNotificationIcon(iconPath) {
        const match = /\/notificationIcons\/([^\.\/]+)\.png$/i.exec(iconPath);
        if (match != null) {
          return MOD_DIR + "Img/notification-icons/" + match[1] + ".svg";
        }
        return iconPath;
      }
      __name(mapNotificationIcon, "mapNotificationIcon");
      if (this.previewImage === "./images/workstation/icon_workstation.svg" || typeof this.sourceId === "string" && this.sourceId.indexOf("workstation") === 0) {
        return MOD_DIR + "Img/SVG/tag-workstation-cpu.svg";
      }
      if (this.previewImage === "./images/workstation/icon_warning.svg") {
        return MOD_DIR + "Img/SVG/tag-workstation-warning.svg";
      }
      if (this.previewImage) {
        if (this.previewImage.indexOf("./images/topic icons/icon_topic_") != 0) {
          return mapNotificationIcon(this.previewImage);
        }
        const topicFile = this.previewImage.substr("./images/topic icons/icon_topic_".length);
        return MOD_DIR + "Img/topics-sq/" + topicFile.replace(".png", "-sq.png");
      }
      if (this.image) {
        return mapNotificationIcon(this.image);
      }
      if (this.header == "News".localize() || this.header == "Local News".localize()) {
        return mapNotificationIcon(
          "./images/notificationIcons/icon_notification_local_news_and_media.png"
        );
      }
      switch (this.getInferredType()) {
        case NotificationType.Events:
          return mapNotificationIcon("./images/notificationIcons/icon_notification_gamers_enquiry.png");
        case NotificationType.NewResearchAvailable:
          return mapNotificationIcon("./images/notificationIcons/icon_notification_research.png");
        case NotificationType.IndustryNews:
          return mapNotificationIcon("./images/notificationIcons/icon_notification_industry_news.png");
        case NotificationType.PlatformNews:
          return mapNotificationIcon("./images/notificationIcons/icon_notification_platform_release.png");
        case NotificationType.GameReports:
          return mapNotificationIcon("./images/notificationIcons/icon_notification_game_report.png");
        case NotificationType.CompanyMilestones:
          return mapNotificationIcon("./images/notificationIcons/icon_notification_award.png");
        default:
          return mapNotificationIcon("./images/notificationIcons/icon_notification_info.png");
      }
    };
    UI._resetCallbacks.remove(UI._resetSidebarNotificationUI);
    tagMod.patch(UI, "_addSidebarNotification", function(notification) {
      decorateSidebarNotification(notification);
    });
    tagMod.patch(UI, "_resetSidebarNotificationUI", function() {
      for (let index = 0; index < GameManager.company.sidebarNotifications.length; index++) {
        decorateSidebarNotification(GameManager.company.sidebarNotifications[index]);
      }
    });
    UI._resetCallbacks.push(UI._resetSidebarNotificationUI);
    tagMod.patch(UI, "showPostMortemComplete", function(options) {
      const gameId = options.text;
      const latestNotification = GameManager.company.notifications[GameManager.company.notifications.length - 1];
      const game = GameManager.company.gameLog.find((entry) => {
        return entry.id == gameId;
      });
      if (game != null && latestNotification) {
        game.flags.tmPostMortem = latestNotification.text;
      }
    });
  }
  __name(installNotifications, "installNotifications");

  // src/presentation/tag/newgame.js
  function installNewGame() {
    $("#resources .dialogNextButton").addClass("btn-tm-action");
    const pickTopicButton = $("#gameDefinitionContentTemplate .pickTopicButton");
    const pickGenreButton = $("#pickGenreButton");
    const pickSecondGenreButton = $("#pickSecondGenreButton");
    const mmoGenreButton = $("#gameDefinitionContentTemplate .gameGenreMMO");
    const topicGenrePanel = $(
      '<div id="tm-topic-genre" class="tm-header-panel tm-topic-genre"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format("Topic and Genre".localize())
    );
    const topicGenreBody = topicGenrePanel.find(".tm-header-panel-body");
    pickTopicButton.addClass("btn-tm-action btn-tm-action-light");
    pickGenreButton.addClass("btn-tm-action btn-tm-action-light");
    pickSecondGenreButton.addClass("btn-tm-action btn-tm-action-light");
    mmoGenreButton.addClass("btn-tm-action btn-tm-action-light");
    $("#targetRating").after(topicGenrePanel);
    pickTopicButton.appendTo(topicGenreBody);
    pickGenreButton.appendTo(topicGenreBody);
    pickSecondGenreButton.appendTo(topicGenreBody);
    mmoGenreButton.appendTo(topicGenreBody);
    const pickPlatformButton = $("#gameDefinitionContentTemplate .pickPlatformButton");
    const platformPanel = $(
      '<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format(
        "Platforms".localize()
      )
    );
    const platformBody = platformPanel.find(".tm-header-panel-body");
    pickPlatformButton.addClass("btn-tm-action btn-tm-action-light");
    $("#tm-topic-genre").after(platformPanel);
    pickPlatformButton.appendTo(platformBody);
    const ratingButtons = $("#targetRating .rating");
    const ratingPanel = $(
      '<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format(
        "Rating".localize()
      )
    );
    const ratingBody = ratingPanel.find(".tm-header-panel-body");
    ratingButtons.filter(".ratingY").addClass("tm-icon tm-icon-fullbleed tm-icon-young").text("Young".localize());
    ratingButtons.filter(".ratingE").addClass("tm-icon tm-icon-fullbleed tm-icon-everyone").text("Everyone".localize());
    ratingButtons.filter(".ratingM").addClass("tm-icon tm-icon-fullbleed tm-icon-mature").text("Mature".localize());
    ratingButtons.addClass("btn-tm-action btn-tm-action-light");
    $("#targetRating").html(ratingPanel);
    ratingButtons.appendTo(ratingBody);
    const pickEngineButton = $(".pickEngineButtonWrapper .pickEngineButton");
    const enginePanel = $(
      '<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format(
        "Choose Engine".localize()
      )
    );
    const engineBody = enginePanel.find(".tm-header-panel-body");
    pickEngineButton.addClass("btn-tm-action btn-tm-action-light");
    $(".pickEngineButtonWrapper").html(enginePanel);
    pickEngineButton.appendTo(engineBody);
    const gameSizeButtons = $("#gameSizeGroup .gameSizeButton");
    const gameSizePanel = $(
      '<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format(
        "Game Size".localize()
      )
    );
    const gameSizeBody = gameSizePanel.find(".tm-header-panel-body");
    gameSizeButtons.filter(".gameSizeSmall").addClass("tm-icon tm-icon-small");
    gameSizeButtons.filter(".gameSizeMedium").addClass("tm-icon tm-icon-medium");
    gameSizeButtons.filter(".gameSizeLarge").addClass("tm-icon tm-icon-large");
    gameSizeButtons.filter(".gameSizeAAA").addClass("tm-icon tm-icon-star");
    gameSizeButtons.addClass("btn-tm-action btn-tm-action-light");
    $("#gameSizeGroup").html(gameSizePanel);
    gameSizeButtons.appendTo(gameSizeBody);
    const basePickTopicClick = UI.pickTopicClick;
    function decorateGenrePicker() {
      const cards = $(".simplemodal-data .selectionOverlayContainer .pickTopicListButton").not(".tm-btn-genre").get();
      if (!cards.length) return;
      cards.sort((a, b) => {
        return parseInt(a.style.top, 10) - parseInt(b.style.top, 10) || parseInt(a.style.left, 10) - parseInt(b.style.left, 10);
      });
      const buttons = $(cards).addClass("tm-btn-genre");
      const grid = $('<div class="tm-genre-grid"></div>').toggleClass("tm-genre-grid-short", cards.length <= 6).insertBefore(buttons.first());
      grid.append(buttons);
      let lastGenre = null;
      if (GameManager.company.gameLog.length > 0) {
        lastGenre = GameManager.company.gameLog[GameManager.company.gameLog.length - 1].genre;
        if (lastGenre)
          grid.before(
            $('<div class="tm-genre-last-used"></div>').text("Last Genre Used".localize() + ": ").append($('<span class="tm-genre-last-used-value"></span>').text(lastGenre.name))
          );
      }
      buttons.each(function() {
        const button = $(this);
        const icon = button.find(".topicIcon");
        const genreName = button.find(".topicButtonText").text();
        const genre = GameGenre.getAll().first(function(candidate) {
          return candidate.name === genreName;
        });
        if (!genre) return;
        const genreId = genre.id.toLowerCase();
        if (/^(action|adventure|rpg|simulation|strategy|casual)$/i.test(genreId)) {
          icon.attr("src", MOD_DIR + "Img/Genres/genre_icon_" + genreId + ".png");
        } else {
          icon.attr("src", MOD_DIR + "Img/Genres/expanded-genres.svg#" + genreId).addClass("tm-expanded-genre-icon");
        }
        if (lastGenre != null && genreId == lastGenre.id.toLowerCase()) {
          button.addClass("tm-btn-genre-last-used");
        }
        const usageCount = GameManager.company.gameLog.filter((game) => {
          return game.genre && game.genre.id.toLowerCase() == genreId;
        }).sum(function() {
          return 1;
        });
        button.append('<div class="tm-topic-uses">' + usageCount + "</div>");
      });
    }
    __name(decorateGenrePicker, "decorateGenrePicker");
    UI.pickTopicClick = function() {
      basePickTopicClick.apply(UI, arguments);
      $(".pickTopicListButton").addClass("tm-btn-topic");
      $(".pickTopicListButton .topicIcon").each(function() {
        const icon = $(this);
        const iconSrc = icon.attr("src");
        if (!iconSrc) return;
        const topicIndex = iconSrc.lastIndexOf("icon_topic_");
        const topicFile = topicIndex != -1 ? iconSrc.substr(topicIndex + "icon_topic_".length) : "generic.png";
        const topicButton = icon.closest(".pickTopicListButton");
        const topicName = topicButton.find(".topicButtonText").text().trim();
        if (topicName != "?") {
          const usageCount = GameManager.company.gameLog.filter((game) => {
            return game.topic.name == topicName;
          }).sum(function() {
            return 1;
          });
          topicButton.append('<div class="tm-topic-uses">' + usageCount + "</div>");
        } else {
          topicButton.addClass("tm-topic-locked");
        }
        icon.one("error", function() {
          icon.attr("src", MOD_DIR + "Img/topics/generic.png");
        }).attr("src", MOD_DIR + "Img/topics/" + topicFile);
      });
      setTimeout(function() {
      }, 100);
    };
    tagMod.patch(UI, "_selectTopic", function() {
      const topicButton = $(".simplemodal-data").find(".pickTopicButton");
      topicButton.get(0).innerText = topicButton.get(0).innerText.trim();
    });
    tagMod.patch(UI, "pickGenreClick", decorateGenrePicker);
    tagMod.patch(UI, "pickSecondGenreClick", decorateGenrePicker);
    const basePickPlatformClick = UI.pickPlatformClick;
    UI.pickPlatformClick = function() {
      basePickPlatformClick.apply(UI, arguments);
      const availablePlatforms = Platforms.getPlatformsOnMarket(GameManager.company);
      $(".platformButton").find(".cost, .licenseCost, .marketShare, .audienceHints, .genreHints").remove();
      $(".platformButton").each(function() {
        const platformButton = $(this);
        const platform = availablePlatforms.find((candidate) => {
          return candidate.name == platformButton.find(".platformTitle").text().trim();
        });
        if (platform == null) {
          return;
        }
        const platformImage = platformButton.find(".platformButtonImage").attr("src");
        platformButton.find(".platformTitle, .platformButtonImage").remove();
        platformButton.append(
          '<div class="tm-platform-item"><div class="tm-platform-item-left"><img class="tm-platform-img" src="' + platformImage + '" /></div><div class="tm-platform-item-right"><div class="tm-platform-title tm-icon tm-icon-console platformTitle">' + platform.name + '</div><div class="tm-platform-stats"><div class="tm-platform-stats-top"></div><div class="tm-platform-stats-bottom"></div></div></div></div>'
        );
        appendPlatformStat(
          ".tm-platform-stats-top",
          "dev-cost",
          "{0}:".format("Dev Cost".localize()),
          UI.getShortNumberString(platform.developmentCosts),
          "red",
          "hammer"
        );
        const marketShare = Platforms.getTotalMarketSizePercent(platform, GameManager.company);
        let marketRank = 1;
        for (let platformIndex = 0; platformIndex < availablePlatforms.length; platformIndex++) {
          if (Platforms.getTotalMarketSizePercent(availablePlatforms[platformIndex], GameManager.company) > marketShare) {
            marketRank++;
          }
        }
        let rankLabel = marketRank + "th";
        switch (marketRank) {
          case 1:
            rankLabel = "1st";
            break;
          case 2:
            rankLabel = "2nd";
            break;
          case 3:
            rankLabel = "3rd";
            break;
        }
        appendPlatformStat(
          ".tm-platform-stats-top",
          "market-share",
          "{0}:".format("Market Share".localize()),
          UI.getPercentNumberString(marketShare) + " " + rankLabel,
          null,
          "pie-chart"
        );
        if (GameManager.company.licencedPlatforms.indexOf(platform) == -1) {
          appendPlatformStat(
            ".tm-platform-item-left",
            "license-cost",
            "{0}:".format("License Cost".localize()),
            UI.getShortNumberString(platform.licencePrize),
            "red",
            "double-dollars"
          );
        }
        appendPlatformStat(
          ".tm-platform-stats-bottom",
          "genre-match",
          "{0}:".format("Genre Match".localize()),
          Knowledge.getPlatformGenreHintHtml(GameManager.company, platform),
          null,
          "game-controller"
        );
        platformButton.find(".tm-platform-item").append(Knowledge.getPlatformAudienceHintHtml(GameManager.company, platform));
        function appendPlatformStat(containerSelector, statClass, label, value, valueClass, iconName) {
          if (valueClass == null) {
            valueClass = "";
          }
          const iconClass = iconName == null ? "" : "tm-icon tm-icon-" + iconName;
          platformButton.find(containerSelector).append(
            '<div class="tm-platform-stats-item tm-platform-stats-' + statClass + " " + iconClass + '"><div class="tm-platform-stats-label">' + label + '</div><div class="tm-platform-stats-value ' + valueClass + '">' + value + "</div></div>"
          );
        }
        __name(appendPlatformStat, "appendPlatformStat");
      });
      $(".removePlatformButton").addClass("btn-tm-action btn-tm-action-danger");
    };
    tagMod.patch(UI, "_updateGameDefinitionNextButtonEnabled", function() {
      const comboHint = $(".gameDefinitionContent .comboHint");
      const hintText = comboHint.text().toLowerCase();
      comboHint.removeClass("red green");
      if (hintText.indexOf("great".localize()) != -1 || hintText.indexOf("good".localize()) != -1) {
        comboHint.addClass("green");
      } else if (hintText.indexOf("bad".localize()) != -1 || hintText.indexOf("terrible".localize()) != -1) {
        comboHint.addClass("red");
      }
    });
    tagMod.patch(UI, "showGameDefinition", function() {
      $("#gameDefinition #gameTitle").after("<hr>");
      $("#gameDefinition .dialogNextButton")[0].addEventListener(
        "click",
        function() {
          setTimeout(function() {
            tagMod.convertSelectList($("#gameDefinition .dialogScreen2 .featureSelectionContainer"));
          }, 0);
        },
        true
      );
    });
    tagMod.patch(UI, "_updateGameDefinitionCost", function() {
      const costLabel = $("#gameDefinition .windowCostLabel");
      const costValue = costLabel.text().trim().substr("Cost: {0}".localize().format("").length);
      costLabel.html("Cost: {0}".localize().format('<span class="tm-cr">' + costValue + "</span>"));
    });
    tagMod.patch(UI, "_updatePickPlatformButtonStates", function() {
      $("#gameDefinitionContentTemplate .pickPlatformButton").each(function() {
        const button = $(this);
        const platformName = button.text().trim();
        const licensedPlatform = GameManager.company.licencedPlatforms.slice().reverse().find((platform) => {
          return platform.name == platformName;
        });
        if (licensedPlatform != null) {
          button.prepend(
            '<img src="' + Platforms.getPlatformImage(licensedPlatform, GameManager.company.currentWeek) + '" />'
          );
        }
      });
    });
  }
  __name(installNewGame, "installNewGame");

  // src/presentation/tag/gamedevelopment.js
  function installGameDevelopment() {
    let baseUpdateFeatureFocusPreview = null;
    let pendingWorkloadGradients = [];
    const stageFourGlyphs = ["performance", "quality", "accessibility"];
    tagMod.patch(UI, "showFeatureList", function(notification, onClosed) {
      const modalContainer = $("#simplemodal-container");
      if (modalContainer.hasClass("smallScreenPopup")) {
        tagMod.moveModal(modalContainer, 5, 0);
      }
      const currentGame = GameManager.company.currentGame;
      const featureTemplate = $("#selectFeatureMenu #selectFeatureMenuTemplate");
      $("#selectFeatureMenuTemplate .featureWindowTitle").remove();
      $("#selectFeatureMenuTemplate .gameName").remove();
      $("#selectFeatureMenuTemplate .topicGenre").remove();
      const currentStage = GameManager.getCurrentDevStage();
      featureTemplate.toggleClass("tagStageFour", currentStage === 4);
      const stageCount = Math.ceil(
        General.getMainMissionCountForGame(currentGame) / Missions.Stage1Missions.length
      );
      const stageTabs = $('<div class="tagDevScreenStageContainer"></div>');
      for (let stage = 1; stage <= stageCount; stage++) {
        let tab = $('<div class="tagDevScreenStage"></div>');
        tab.attr("id", "tagDevScreenStage" + stage).text("Stage {0}".localize("tag development stage tab").format(stage));
        if (stage === currentStage) tab.addClass("tagDevScreenCurrentStage").attr("aria-current", "step");
        stageTabs.append(tab);
      }
      featureTemplate.prepend("<hr>").prepend(stageTabs);
      featureTemplate.prepend("<hr>");
      featureTemplate.prepend('<div class="tagDevScreenInfo"></div>');
      const infoPanel = featureTemplate.find(".tagDevScreenInfo");
      if (currentGame.secondGenre) {
        infoPanel.prepend(
          '<div class="tagDevScreenTopicGenre tagGenLightText">' + currentGame.topic.name + "/" + currentGame.genre.name + "-" + currentGame.secondGenre.name + "</div>"
        );
      } else {
        infoPanel.prepend(
          '<div class="tagDevScreenTopicGenre tagGenLightText">' + currentGame.topic.name + "/" + currentGame.genre.name + "</div>"
        );
      }
      infoPanel.prepend(
        '<div class="tagDevScreenGameName tagGenDarkText">' + "Development".localize() + ": <b>" + currentGame.title + "</b></div>"
      );
      featureTemplate.find(".focusSliderWrapper").each(function(index) {
        let levelSuffix = "{0} Lvl. {1}".localize("{0} feature name, {1} lvl number").format("a", "a");
        levelSuffix = levelSuffix.substr(1, levelSuffix.length - 3);
        const titleElement = $(this).find(".focusSliderTitle");
        titleElement.text(titleElement.text().substr(0, titleElement.text().indexOf(levelSuffix)));
        titleElement.insertAfter($(this).find(".focusSliderHint"));
        $('<div class="tagFocusSliderAmount"></div>').insertAfter($(this).find(".focusSliderHint"));
        if (currentStage === 4 && stageFourGlyphs[index]) {
          const mission = $('<div class="tagStageMission"></div>').prependTo(this);
          mission.append(
            $('<span class="tag-core-medallion" aria-hidden="true"></span>').addClass(
              "tag-glyph-" + stageFourGlyphs[index]
            )
          );
          mission.append(titleElement);
        }
      });
      if (currentStage === 4)
        featureTemplate.find(".okButton").addClass("tag-glyph-action tag-glyph-check");
      featureTemplate.find(".featureDurationPreview").html('<div class="tagFeatureFocusPercent"></div>');
      $("#selectFeatureMenu #selectFeatureMenuTemplate").find(".featureSelectionPanel .cost").html(
        '<div class="tagCostCost">{0}</div><div class="tagFeatureCost">{1}</div>'.format(
          "Cost: ".localize(),
          UI.getShortNumberString(UI._getGameFeatureCosts())
        )
      );
      $("#selectFeatureMenu").find(".featureSelectionPanel").find(".selectableGameFeatureItem").click(function() {
        $("#selectFeatureMenu #selectFeatureMenuTemplate").find(".featureSelectionPanel .cost").html(
          '<div class="tagCostCost">{0}</div><div class="tagFeatureCost">{1}</div>'.format(
            "Cost: ".localize(),
            UI.getShortNumberString(UI._getGameFeatureCosts())
          )
        );
      });
      tagMod.convertSelectList($("#selectFeatureMenu .featureSelectionContainer"));
      $("#selectFeatureMenu").find(".featureSelectionPanel").find(".windowTitle").html(
        '<img class="tagFatCheckmarkIcon" src="' + MOD_DIR + 'Img/SVG/tag-fatCheckmark.svg"><span style="margin-left: 8px; ">{0}</span>'.format(
          "Features".localize()
        )
      );
      $("#selectFeatureMenu").find(".featureStaffAsignPanel").find(".windowTitle").html(
        '<img class="tagFatCheckmarkIcon" src="' + MOD_DIR + 'Img/SVG/tag-staffTrans.svg"><span style="margin-left: 8px; ">{0}</span>'.format(
          "Staff".localize()
        )
      );
      UI._updateFeatureFocusPreview();
      setTimeout(refreshStaffWorkloadGradients, 100);
    });
    baseUpdateFeatureFocusPreview = UI._updateFeatureFocusPreview;
    UI._updateFeatureFocusPreview = function() {
      baseUpdateFeatureFocusPreview();
      $("#selectFeatureMenu #selectFeatureMenuTemplate").find(".focusSliderWrapper").each(function() {
        const amountElement = $(this).find(".tagFocusSliderAmount");
        if ($(this).hasClass("feature1")) {
          amountElement.html(UI._getSelectedSliderValues()[0].toString() + "%");
        } else if ($(this).hasClass("feature2")) {
          amountElement.html(UI._getSelectedSliderValues()[1].toString() + "%");
        } else if ($(this).hasClass("feature3")) {
          amountElement.html(UI._getSelectedSliderValues()[2].toString() + "%");
        }
      });
      $("#selectFeatureMenu #selectFeatureMenuTemplate").find(".featureDurationPreview").each(function() {
        const percentElement = $(this).find(".tagFeatureFocusPercent");
        if ($(this).hasClass("featurePreview1")) {
          percentElement.html(
            Math.roundToDecimals(UI._getSelectedFeaturePercentages()[0], 1).toString() + "%"
          );
        } else if ($(this).hasClass("featurePreview2")) {
          percentElement.html(
            Math.roundToDecimals(UI._getSelectedFeaturePercentages()[1], 1).toString() + "%"
          );
        } else if ($(this).hasClass("featurePreview3")) {
          percentElement.html(
            Math.roundToDecimals(UI._getSelectedFeaturePercentages()[2], 1).toString() + "%"
          );
        }
      });
      refreshStaffWorkloadGradients();
    };
    const refreshStaffWorkloadGradients = /* @__PURE__ */ __name(function() {
      $("#selectFeatureMenu .staffListItem .workload").each(function() {
        const workloadElement = $(this);
        const overloadRatio = ((parseInt(workloadElement.siblings(".responsibility").text().replace("%", ""), 10) - 100) / 50).clamp(0, 1);
        pendingWorkloadGradients.push({
          $el: workloadElement,
          topColor: createjs.Graphics.getHSL(
            146 - 126 * overloadRatio,
            61 + 39 * overloadRatio,
            59 + -9 * overloadRatio
          ),
          bottomColor: createjs.Graphics.getHSL(
            168 - 175 * overloadRatio,
            76 + 16 * overloadRatio,
            36 + -2 * overloadRatio
          )
        });
      });
    }, "refreshStaffWorkloadGradients");
    GameManager.addTickListener(function() {
      if (pendingWorkloadGradients.length == 0) {
        return;
      }
      for (let index = 0; index < pendingWorkloadGradients.length; index++) {
        let gradient = pendingWorkloadGradients[index];
        gradient.$el.css(
          "background-image",
          "linear-gradient(to bottom, " + gradient.topColor + " 0%, " + gradient.bottomColor + " 100%)"
        );
      }
      pendingWorkloadGradients = [];
    }, false);
    tagMod.patch(UI, "_updateStaffListForFeatures", function() {
      const company = GameManager.company;
      const staffContainer = $(".simplemodal-data").find(".staffListContainer");
      const staffMembers = company.staff;
      for (let staffIndex = 0; staffIndex < staffMembers.length; staffIndex++) {
        let staffMember = staffMembers[staffIndex];
        let staffItem = tagMod.buildStaffItem(staffMember);
        let listItem = staffContainer.find(".staffListItem").slice(staffIndex, staffIndex + 1);
        listItem.removeClass("staffItemBorder");
        listItem.find(".specialization, .staffName, .pointsDisplayContainer, .workloadTrack").remove();
        listItem.append(staffItem);
        staffItem.find(".tm-staff-item-name").addClass("staffName");
        let barElement = staffItem.find(".tm-staff-item-bar");
        let responsibilityElement = listItem.find(".responsibility");
        let workloadElement = listItem.find(".workload");
        responsibilityElement.addClass("tm-staff-item-bar-inner");
        barElement.empty().append(workloadElement).append(
          $('<span class="tag-workload-label"></span>').text("Workload".localize("development staff"))
        ).append(responsibilityElement);
      }
    });
    $("body").on("drop", ".focusSliderWrapper", function() {
      refreshStaffWorkloadGradients();
    });
    tagMod.patch(UI, "featuresSelectedClick", function() {
      const stageNumber = GameManager.getCurrentDevStage();
      const sliderValues = UI.getDevStageSliderValues(GameManager.getCurrentDevStage());
      const currentGame = GameManager.company.currentGame;
      if (currentGame.flags.tmSliderPercentages == null) {
        currentGame.flags.tmSliderPercentages = {};
      }
      currentGame.flags.tmSliderPercentages["stage" + stageNumber] = sliderValues.slice();
    });
  }
  __name(installGameDevelopment, "installGameDevelopment");

  // src/presentation/tag/gamereviews.js
  function installGameReviews() {
    const reviewWindowHtml = '<div id="tagReviewWindow"><div class="tagReviewSideContainer windowBorder"><div class="tagSideTitleBox windowTitle">{0}</div><div class="tagReviewAverageScore"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div> <div class="tagReviewRating"></div> </div> </div> </div> <div class="tagReviewContinueButton btn-tm-action btn-tm-action-success">{1}</div> </div><div class="tagReviewMainContainer windowBorder"><div class="tagVR"></div><div class="tagVR"></div><div class="tagVR"></div> <div class="tagReviewGameTitle windowTitle"><span></span></div><button type="button" class="tagReviewSkipButton btn-tm-action btn-tm-action-light tag-glyph-action tag-glyph-skip">{2}</button><div class="tagReviewsContainer">  <div class="tagReviewItem tagReview1"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div> <div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div> </div><div class="tagVR" style="margin-left: 225.4px;"></div> <div class="tagReviewItem tagReview2"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"> <div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div> </div> <div class="tagVR" style="margin-left: 450.8px;"></div> <div class="tagReviewItem tagReview3"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"><div class="tagReviewRatingNum">0</div> <div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div> </div> <div class="tagVR" style="margin-left: 675.8px;"></div> <div class="tagReviewItem tagReview4"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"><div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div></div></div></div></div>'.format("Overall Score".localize(), "Continue".localize(), "Skip".localize());
    $("#reviewWindow").html(reviewWindowHtml);
    $("#reviewWindow").removeAttr("class");
    $("#reviewItemTemplate").html(
      '<div id="tagReviewItemTemplate" class="tagReviewItem"> <div class="tagReviewCircleOuter"> <div class="tagReviewRatingTrack"> <div class="score tagReviewRatingNum">0</div> <div class="tagReviewRating"></div> </div> </div> <div class="tagReviewMsg"></div> <div class="tagReviewReviewer"></div></div>'
    );
    $("#reviewItemTemplate").removeAttr("class");
    const reviewAnimator = {
      reviewSpeedModifier: 1,
      generation: 0
    };
    function stopReviewAnimation(reviewWindow) {
      reviewAnimator.generation++;
      reviewWindow.find(".tagReview, .tagVR, .tagReviewSideContainer, .tagReviewContinueButton").stop(true);
      reviewWindow.find(".tagReviewMsg, .tagReviewReviewer").finishTypewrite();
      reviewWindow.find(".tagReviewRating").off("circle-animation-end");
    }
    __name(stopReviewAnimation, "stopReviewAnimation");
    UI.showReviewWindow = function(notification, onClosed) {
      const reviewWindow = $("#tagReviewWindow");
      const modalOptions = {
        disableCheckForNotifications: true,
        onOpen: /* @__PURE__ */ __name(function() {
          reviewAnimator.animateReviews();
        }, "onOpen"),
        onClose: /* @__PURE__ */ __name(function() {
          stopReviewAnimation(reviewWindow);
          GameManager.company.activeNotifications.remove(notification);
          TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.reviewWindowClose, {
            company: GameManager.company
          });
        }, "onClose")
      };
      reviewWindow.find(".tagReviewContinueButton").hide().clickExclOnce(function() {
        UI.closeModal(onClosed);
      });
      reviewWindow.find(".tagReviewSkipButton").show().clickExclOnce(function() {
        Sound.click();
        stopReviewAnimation(reviewWindow);
        const reviews = GameManager.company.gameLog.last().reviews;
        reviewWindow.find(".tagReview").each(function(index) {
          const review = reviews[index];
          const item = $(this).css({ marginLeft: 0, opacity: 1 }).show();
          applyReviewCircle(item, review.score, true);
          item.find(".tagReviewMsg").text(review.message);
          item.find(".tagReviewReviewer").text("- " + review.reviewerName);
        });
        reviewWindow.find(".tagVR").show();
        reviewWindow.find(".tagReviewSideContainer").css("right", 0).show();
        applyReviewCircle(
          reviewWindow.find(".tagReviewAverageScore"),
          reviews.average(function(review) {
            return review.score;
          }),
          true
        );
        reviewWindow.find(".tagReviewSkipButton").hide();
        reviewWindow.find(".tagReviewContinueButton").show();
      });
      UI.showModalContent("#reviewWindow", modalOptions);
    };
    $(window).on("click", function() {
      if (reviewAnimator.reviewSpeedModifier < 3) {
        reviewAnimator.reviewSpeedModifier = 3;
      }
    });
    reviewAnimator.animateReviewItem = function(selector, review, onComplete) {
      const reviewElement = $("#tagReviewWindow").find(selector);
      const generation = reviewAnimator.generation;
      function animateScoreCounter(reviewItem, finalScore) {
        let elapsed = 0;
        const gameId = GameManager.gameId;
        for (let step = 0; step < 45; step++) {
          elapsed += step / 4 * 20 / reviewAnimator.reviewSpeedModifier;
          setTimeout(function() {
            if (gameId != GameManager.gameId || generation !== reviewAnimator.generation) {
              return;
            }
            const progress = (step + 1) / 45;
            const displayScore = progress == 1 ? finalScore : Math.floor(finalScore + 9 * Math.random() * (1 - progress) * Math.randomSign()).clamp(
              1,
              10
            );
            if (parseInt(reviewItem.find(".tagReviewRatingNum").text(), 10) != displayScore) {
              Sound.playSoundOnce("reviewTack", 0.15);
            }
            reviewItem.find(".tagReviewRatingNum").text(displayScore);
          }, elapsed);
        }
        return elapsed + 300 / reviewAnimator.reviewSpeedModifier;
      }
      __name(animateScoreCounter, "animateScoreCounter");
      const scoreDelay = animateScoreCounter(reviewElement, review.score);
      setTimeout(function() {
        if (generation !== reviewAnimator.generation) return;
        applyReviewCircle(reviewElement, review.score, null, null, null, true).on(
          "circle-animation-end",
          function() {
            if (generation !== reviewAnimator.generation) return;
            reviewElement.find(".tagReviewMsg").text(review.message).typewrite({
              delay: 20,
              soundLoop: "notificationTyping",
              volume: 0.12,
              callback: /* @__PURE__ */ __name(function() {
                if (generation !== reviewAnimator.generation) return;
                reviewElement.find(".tagReviewReviewer").text("- " + review.reviewerName).typewrite({
                  delay: 20,
                  wait: 200,
                  soundLoop: "notificationTyping",
                  volume: 0.12,
                  callback: /* @__PURE__ */ __name(function() {
                    if (onComplete && generation === reviewAnimator.generation) {
                      onComplete();
                    }
                  }, "callback")
                });
              }, "callback")
            });
          }
        );
      }, scoreDelay);
    };
    reviewAnimator.animateAverageScore = function(onComplete) {
      const averageScore = GameManager.company.gameLog.last().reviews.average(function(review) {
        return review.score;
      });
      applyReviewCircle($("#tagReviewWindow").find(".tagReviewAverageScore"), averageScore).on(
        "circle-animation-end",
        function() {
          if (onComplete) {
            onComplete();
          }
        }
      );
    };
    reviewAnimator.animateReviews = function() {
      reviewAnimator.reviewSpeedModifier = 1;
      if (TechTycoon.getDataStore("TAGMod").settings["insta-reviews"]) {
        reviewAnimator.reviewSpeedModifier = 300;
      }
      const reviewWindow = $("#tagReviewWindow");
      const reviews = GameManager.company.gameLog.last().reviews;
      reviewWindow.find(".tagReviewGameTitle span").text("Reviews for {0}".localize().format(GameManager.company.gameLog.last().title));
      reviewWindow.find(".tagReviewsContainer").empty();
      reviewWindow.find(".tagVR").hide();
      reviewWindow.find(".tagReviewSideContainer").hide();
      reviewWindow.find(".tagReviewSideContainer").css("right", "250px");
      const review1 = $("#tagReviewItemTemplate").clone();
      const review2 = $("#tagReviewItemTemplate").clone();
      const review3 = $("#tagReviewItemTemplate").clone();
      const review4 = $("#tagReviewItemTemplate").clone();
      review1.attr("style", "margin-left: -120px; opacity: 0; z-index: 10;");
      review2.attr("style", "margin-left: -120px; opacity: 0; z-index: 9;");
      review3.attr("style", "margin-left: -120px; opacity: 0; z-index: 8;");
      review4.attr("style", "margin-left: -120px; opacity: 0; z-index: 7;");
      review1.addClass("tagReview1").addClass("tagReview");
      review2.addClass("tagReview2").addClass("tagReview");
      review3.addClass("tagReview3").addClass("tagReview");
      review4.addClass("tagReview4").addClass("tagReview");
      reviewWindow.find(".tagReviewsContainer").append(review1);
      reviewWindow.find(".tagReviewsContainer").append(review2);
      reviewWindow.find(".tagReviewsContainer").append(review3);
      reviewWindow.find(".tagReviewsContainer").append(review4);
      reviewWindow.find(".tagReview").hide();
      reviewWindow.find(".tagReview1").show();
      reviewWindow.find(".tagReview1").animate(
        { marginLeft: "0px", opacity: 1 },
        600 / reviewAnimator.reviewSpeedModifier,
        "ease-in",
        function() {
          reviewWindow.find(".tagVR").eq(0).fadeIn();
          reviewAnimator.animateReviewItem(".tagReview1", reviews[0], function() {
            reviewWindow.find(".tagReview2").show();
            reviewWindow.find(".tagReview2").animate(
              { marginLeft: "0px", opacity: 1 },
              600 / reviewAnimator.reviewSpeedModifier,
              "ease-in",
              function() {
                reviewWindow.find(".tagVR").eq(1).fadeIn();
                reviewAnimator.animateReviewItem(".tagReview2", reviews[1], function() {
                  reviewWindow.find(".tagReview3").show();
                  reviewWindow.find(".tagReview3").animate(
                    { marginLeft: "0px", opacity: 1 },
                    600 / reviewAnimator.reviewSpeedModifier,
                    "ease-in",
                    function() {
                      reviewWindow.find(".tagVR").eq(2).fadeIn();
                      reviewAnimator.animateReviewItem(".tagReview3", reviews[2], function() {
                        reviewWindow.find(".tagReview4").show();
                        reviewWindow.find(".tagReview4").animate(
                          { marginLeft: "0px", opacity: 1 },
                          600 / reviewAnimator.reviewSpeedModifier,
                          "ease-in",
                          function() {
                            reviewAnimator.animateReviewItem(
                              ".tagReview4",
                              reviews[3],
                              function() {
                                reviewWindow.find(".tagReviewSideContainer").show();
                                reviewWindow.find(".tagReviewSideContainer").animate(
                                  { right: "0px" },
                                  600 / reviewAnimator.reviewSpeedModifier,
                                  function() {
                                    reviewAnimator.animateAverageScore(function() {
                                      reviewWindow.find(".tagReviewSkipButton").hide();
                                      reviewWindow.find(".tagReviewContinueButton").fadeIn();
                                    });
                                  }
                                );
                              }
                            );
                          }
                        );
                      });
                    }
                  );
                });
              }
            );
          });
        }
      );
    };
  }
  __name(installGameReviews, "installGameReviews");

  // src/presentation/tag/gamehistory.js
  function installGameHistory() {
    tagMod.patch(UI, "showGameHistory", function(notification, sequelPickerMode, onClose) {
      let games = sequelPickerMode ? GameManager.flags.createPack === true ? GameManager.company.getPossibleGamesForPack() : GameManager.company.getPossibleGamesForSequel() : GameManager.company.gameLog;
      games = games.slice();
      if (games.length == 0) {
        return;
      }
      games.sort((left, right) => {
        return left.releaseWeek < right.releaseWeek ? 1 : -1;
      });
      const modalContainer = $("#gameHistoryDialog").parent();
      modalContainer.css("width", "520px").css("left", parseFloat(modalContainer.css("left")) + 70 + "px");
      modalContainer.append(
        '<div class="tm-modal-side-panel tm-modal-side-panel-left"><div class="tm-modal-title tm-icon tm-icon-grey-square tm-icon-game-controller-white">{0}</div><div class="tm-modal-side-panel-content tm-game-list"></div></div><div class="tm-modal-side-panel tm-modal-side-panel-right"><div class="tm-modal-title tm-icon tm-icon-grey-square tm-icon-info">{1}</div><div class="tm-game-info-actions"></div><div class="tm-game-info tm-modal-side-panel-content"><div class="tm-titled-separator tm-icon tm-icon-gear">{2}</div><div class="tm-game-info-engine"></div><div class="tm-titled-separator tm-icon tm-icon-features">{3}</div><div class="tm-game-info-features tm-feature-list"></div><div class="tm-titled-separator tm-icon tm-icon-hammer">{4}</div><div class="tm-game-info-dev-stages"></div><div class="tm-titled-separator tm-icon tm-icon-insights">{5}</div><div class="tm-game-info-post-mortem"></div></div>'.format(
          "Game History".localize(),
          "Game Info".localize(),
          "Engine".localize(),
          "Features".localize(),
          "Development".localize(),
          "Insights".localize()
        )
      );
      $("#gameHistoryDialog .windowTitle").removeClass("windowTitle").addClass("tm-modal-title has-subtitle").html('<div class="tm-modal-title-main"></div><div class="tm-modal-title-sub"></div>');
      tagMod.setupListDisplay(
        modalContainer.find(".tm-game-list"),
        $("#gameHistoryContent"),
        games,
        function(game, selectedIndex) {
          let platformIndex;
          $("#gameHistoryDialog .tm-modal-title-main").text(game.title);
          $("#gameHistoryDialog .tm-modal-title-sub").text(tagMod.getGameTopicGenreString(game));
          const detailPanel = $(
            ('<div class="tm-list-content rsActiveSlide"><div class="tm-contract-row"><div class="tm-contract-rating"></div><div class="tm-game-history-badges"><img class="backdrop" src="' + MOD_DIR + 'Img/Badges/badgesBackdrop.png"></div></div><div class="tm-contract-row"><div class="tm-contract-req-aud"><div class="tm-contract-row-title">{0}</div><div class="tm-contract-requirements"></div><div class="tm-contract-audience"></div></div><div class="tm-contract-platforms-wrapper"><div class="tm-contract-row-title">{1}</div><div class="tm-contract-platforms"></div></div></div></div>').format("Statistics".localize(), "Platforms".localize())
          );
          const ratingContainer = detailPanel.find(".tm-contract-rating");
          const badgeContainer = detailPanel.find(".tm-game-history-badges");
          const requirementsContainer = detailPanel.find(".tm-contract-requirements");
          const audienceContainer = detailPanel.find(".tm-contract-audience");
          const platformsContainer = detailPanel.find(".tm-contract-platforms");
          let revenue = game.revenue;
          if (revenue == null || isNaN(revenue)) {
            revenue = 0;
          }
          const profit = revenue - game.costs;
          const profitClass = profit >= 0 ? "green" : "red";
          const averageScore = tagMod.getAverageGameScore(game);
          if (game.reviewMessageDisplayed) {
            generateReviewCircle(ratingContainer, 120, averageScore, true);
          } else {
            generateReviewCircle(ratingContainer, 120, null, true);
          }
          if (game.id == GameManager.company.getBestSeller().id) {
            badgeContainer.append('<img src="' + MOD_DIR + 'Img/Badges/best-seller.png"></img>');
          }
          if (averageScore >= 9 && game.topSalesRank == 1) {
            badgeContainer.append('<img src="' + MOD_DIR + 'Img/Badges/game-of-the-year.png"></img>');
          }
          if (game.flags.pirated) {
            let piracyRate = "?";
            if (game.flags.postMortemCompleted) {
              piracyRate = Math.floor(game.flags.piracyRate) + "%";
            }
            requirementsContainer.append(buildRequirementRow("Piracy Rate".localize(), piracyRate));
          }
          requirementsContainer.append(
            buildRequirementRow("Game Size".localize(), General.getGameSizeLabel(game.gameSize))
          );
          requirementsContainer.append(
            buildRequirementRow(
              "Units Sold".localize(),
              game.unitsSold != null ? UI.getLongNumberString(game.unitsSold) : "0"
            )
          );
          requirementsContainer.append(
            buildRequirementRow(
              "Costs".localize(),
              '<div class="red">' + UI.getShortNumberString(game.costs) + "</div>"
            )
          );
          requirementsContainer.append(
            buildRequirementRow(
              "Revenue".localize(),
              '<div class="green">' + UI.getShortNumberString(revenue) + "</div>"
            )
          );
          requirementsContainer.append(
            buildRequirementRow(
              "Profit".localize(),
              '<div class="' + profitClass + '">' + UI.getShortNumberString(profit) + "</div>"
            )
          );
          requirementsContainer.append(
            buildRequirementRow("Released".localize(), tagMod.dateToString(game.releaseWeek))
          );
          requirementsContainer.append(
            buildRequirementRow(
              "Fans".localize(),
              UI.getLongNumberString(Math.max(0, Math.round(game.fansChanged)))
            )
          );
          if (game.topSalesRank > 0) {
            requirementsContainer.append(
              buildRequirementRow("Top Sales Rank".localize(), "#" + game.topSalesRank)
            );
          }
          if (game.targetAudience) {
            const audienceImage = MOD_DIR + "Img/Ratings/" + game.targetAudience + ".png";
            audienceContainer.append('<img class="tm-audience-rating" src="' + audienceImage + '" />');
          }
          for (platformIndex = 0; platformIndex < game.platforms.length; platformIndex++) {
            let platform = game.platforms[platformIndex];
            let platformImage = Platforms.getPlatformImage(platform, GameManager.company.currentWeek);
            platformsContainer.append(
              '<div class="tm-platform"><div class="tm-platform-img"><img src="' + platformImage + '" /></div><div class="tm-platform-label">' + platform.name + "</div></div>"
            );
          }
          const infoPanel = modalContainer.find(".tm-game-info");
          const actionsPanel = modalContainer.find(".tm-game-info-actions");
          const enginePanel = infoPanel.find(".tm-game-info-engine");
          const featuresPanel = infoPanel.find(".tm-game-info-features");
          const stagesPanel = infoPanel.find(".tm-game-info-dev-stages");
          const postMortemPanel = infoPanel.find(".tm-game-info-post-mortem");
          if (game.canDoPostMortem()) {
            actionsPanel.show();
            const hasAvailableStaff = GameManager.company.staff.find(tagMod.staffAvailableToWork) != null;
            actionsPanel.html(
              '<div class="btn-generate-report btn-tm-action btn-tm-action-primary" data-id="' + game.id + '">{0}</div>'.format("Generate Report".localize())
            );
            if (!hasAvailableStaff) {
              actionsPanel.find(".btn-generate-report").addClass("disabledButton");
            }
          } else {
            actionsPanel.hide();
          }
          if (game.engine) {
            enginePanel.html(
              '<div class="tm-engine"><div class="tm-engine-name"></div><div class="tm-engine-details"><div class="tm-engine-current"></div><div class="tm-engine-cost red"></div></div></div>'
            );
            const engineName = enginePanel.find(".tm-engine-name");
            const engineStatus = enginePanel.find(".tm-engine-current");
            const engineCost = enginePanel.find(".tm-engine-cost");
            const latestEngine = GameManager.company.engines.last();
            engineName.text(game.engine.name);
            if (game.engine.id == latestEngine.id) {
              engineStatus.addClass("green").text("Current Engine".localize());
            } else {
              engineStatus.addClass("red").text("Old Engine".localize());
            }
            engineCost.text(UI.getShortNumberString(game.engine.costs));
          } else {
            enginePanel.text("No Engine".localize());
          }
          featuresPanel.empty();
          const sortedFeatures = game.features.slice();
          sortedFeatures.sort((leftFeature, rightFeature) => {
            return getFeatureCategoryOrder(leftFeature) < getFeatureCategoryOrder(rightFeature) ? -1 : 1;
          });
          for (platformIndex = 0; platformIndex < sortedFeatures.length; platformIndex++) {
            let feature = sortedFeatures[platformIndex];
            featuresPanel.append(
              '<div class="tm-feature tm-icon-sm ' + tagMod.getIconClassFromCategory(feature.categoryDisplayName) + '">' + feature.name + "</div>"
            );
          }
          stagesPanel.empty();
          appendDevelopmentStage(stagesPanel, 1, ["Engine", "Gameplay", "Story/Quests"]);
          appendDevelopmentStage(stagesPanel, 2, ["Dialogs", "Level Design", "AI"]);
          appendDevelopmentStage(stagesPanel, 3, ["World Design", "Graphic", "Sound"]);
          if (game.flags.postMortemCompleted) {
            if (game.flags.tmPostMortem == null) {
              UI.showPostMortemComplete({ text: game.id });
              GameManager.company.notifications.pop();
            }
            postMortemPanel.html(
              game.flags.tmPostMortem.replace(/\[pause:500\]/g, "").replace(/{n}/g, "<br><br>").replace(/\n/g, "<br>")
            );
          } else if (game.canDoPostMortem()) {
            postMortemPanel.text("Need to generate a report first.".localize());
          } else {
            postMortemPanel.text("Time has elapsed to generate a report.".localize());
          }
          detailPanel.append('<div class="gameId" style="display:none">' + game.id + "</div>");
          return detailPanel;
          function appendDevelopmentStage(stageContainer, stageNumber, componentIds) {
            const stagePanel = $(
              '<div class="tm-dev-stage"><div class="tm-dev-stage-name"></div><div class="tm-dev-stage-comps"></div></div>'
            );
            const stageTitle = stagePanel.find(".tm-dev-stage-name");
            const componentsContainer = stagePanel.find(".tm-dev-stage-comps");
            stageTitle.text("{0} {1}".format("Stage".localize(), stageNumber));
            for (let componentIndex = 0; componentIndex < componentIds.length; componentIndex++) {
              let componentId = componentIds[componentIndex];
              let componentPanel = $(
                '<div class="tm-comp"><div class="tm-comp-rating"></div><div class="tm-comp-label"></div></div>'
              );
              let ratingElement = componentPanel.find(".tm-comp-rating");
              componentPanel.find(".tm-comp-label").text(componentId.localize());
              let gradientColors = null;
              switch (componentIndex) {
                case 0:
                  gradientColors = ["#f64646", "#951a74"];
                  break;
                case 1:
                  gradientColors = ["#b6cb6b", "#16a085"];
                  break;
                case 2:
                  gradientColors = ["#29d6dd", "#1e79ae"];
                  break;
              }
              let completionPercent = 0;
              if (game.flags.tmSliderPercentages != null && game.flags.tmSliderPercentages["stage" + stageNumber] != null) {
                completionPercent = game.flags.tmSliderPercentages["stage" + stageNumber][componentIndex];
              } else {
                let featureLogEntry = game.featureLog.filter((entry) => {
                  return entry.missionType === "mission" && entry.id == componentId;
                })[0];
                completionPercent = 100 * (featureLogEntry.duration / General.getGameSizeDurationFactor(game.gameSize) / General.getMultiPlatformDurationFactor(game) / (3 * Missions.BASE_DURATION));
              }
              generateReviewCircle(ratingElement, 60, completionPercent, true, gradientColors, 100);
              componentsContainer.append(componentPanel);
            }
            stageContainer.append(stagePanel);
          }
          __name(appendDevelopmentStage, "appendDevelopmentStage");
        },
        function(game, listIndex) {
          const listItem = $(
            '<div class="btn-tm-action btn-tm-action-light btn-tm-list-select' + (listIndex == 0 ? " selected" : "") + ' tm-game-item"><div class="tm-game-item-rating"></div><div class="tm-game-item-title-wrapper"><div class="tm-game-item-title"></div><div class="tm-game-item-subtitle"></div></div><div class="tm-game-item-extra"><div class="tm-game-item-revenue green"></div><div class="tm-game-item-cost red"></div></div></div>'
          );
          const ratingElement = listItem.find(".tm-game-item-rating");
          const titleElement = listItem.find(".tm-game-item-title");
          const subtitleElement = listItem.find(".tm-game-item-subtitle");
          const revenueElement = listItem.find(".tm-game-item-revenue");
          const costElement = listItem.find(".tm-game-item-cost");
          if (game.reviewMessageDisplayed) {
            generateReviewCircle(ratingElement, 50, tagMod.getAverageGameScore(game), true);
          } else {
            generateReviewCircle(ratingElement, 50, null, true);
          }
          titleElement.text(game.title);
          subtitleElement.text(tagMod.getGameTopicGenreString(game));
          let listRevenue = game.revenue;
          if (listRevenue == null || isNaN(listRevenue)) {
            listRevenue = 0;
          }
          revenueElement.text(UI.getShortNumberString(listRevenue));
          costElement.text(UI.getShortNumberString(game.costs));
          return listItem;
        }
      );
    });
    function buildRequirementRow(label, value) {
      return $(
        '<div class="tm-contract-requirement-item"><div class="tm-contract-requirement-item-label">' + label + ':</div><div class="tm-contract-requirement-item-value">' + value + "</div></div>"
      );
    }
    __name(buildRequirementRow, "buildRequirementRow");
    function getFeatureCategoryOrder(feature) {
      switch (feature.categoryDisplayName) {
        case "Engine".localize():
          return 0;
        case "Gameplay".localize():
          return 1;
        case "Story/Quests".localize():
          return 2;
        case "Dialogues".localize():
          return 3;
        case "Level Design".localize():
          return 4;
        case "A.I.".localize():
          return 5;
        case "World Design".localize():
          return 6;
        case "Graphic".localize():
          return 7;
        case "Sound".localize():
          return 8;
      }
      return 9;
    }
    __name(getFeatureCategoryOrder, "getFeatureCategoryOrder");
  }
  __name(installGameHistory, "installGameHistory");

  // src/presentation/tag/createengine.js
  function installCreateEngine() {
    tagMod.patch(UI, "showCreateEngineMenu", function() {
      function updateEngineCostLabel() {
        const costLabel = $("#createEngineMenu .windowCostLabel");
        const costValue = costLabel.text().trim().substr("Cost: {0}".localize().format("").length);
        costLabel.html("Cost: {0}".localize().format('<span class="tm-cr">' + costValue + "</span>"));
      }
      __name(updateEngineCostLabel, "updateEngineCostLabel");
      tagMod.convertSelectList($("#createEngineMenu .enginePartsContainer"));
      $("#createEngineMenu").on("click", updateEngineCostLabel);
      updateEngineCostLabel();
    });
  }
  __name(installCreateEngine, "installCreateEngine");

  // src/presentation/tag/infostats.js
  function installInfoStats() {
    let activeSeries = null;
    let chartGranularity = "weekly";
    let chartTheme = null;
    $("#resources").append(buildInfoStatsTemplate());
    tagMod.showInfoStatsChartOptions = function() {
      $("#tagInfoStatsWindow").find(".tagChartOptionsSlide").slideToggle(200);
    };
    tagMod.makeInfoChartWeekly = function() {
      selectChartGranularity(0, "weekly");
    };
    tagMod.makeInfoChartMonthly = function() {
      selectChartGranularity(1, "monthly");
    };
    tagMod.makeInfoChartAnnually = function() {
      selectChartGranularity(2, "yearly");
    };
    tagMod.infStMoneyTab = function() {
      selectSeriesTab(".tagInfStMoneyTab", ["revenue", "cost"]);
    };
    tagMod.infStGamesTab = function() {
      selectSeriesTab(".tagInfStGamesTab", ["game.sales"]);
    };
    tagMod.infStConsoleTab = function() {
      selectSeriesTab(".tagInfStConsoleTab", ["console.sales"]);
    };
    tagMod.infStPayrollTab = function() {
      selectSeriesTab(".tagInfStPayrollTab", ["staff.salary"]);
    };
    tagMod.showInfoStats = function() {
      const windowTemplate = $("#tagInfoStatsWindowTemplate").clone();
      const modalOptions = {
        close: true,
        disableCheckForNotifications: true,
        onOpen: /* @__PURE__ */ __name(function() {
          UI.closeContextMenu();
          windowTemplate.attr("id", "tagInfoStatsWindow");
          resetChartOptions();
          tagMod.infStMoneyTab();
        }, "onOpen"),
        onClose: /* @__PURE__ */ __name(function() {
          GameManager.resume(true);
        }, "onClose")
      };
      UI.showModalContent(windowTemplate, modalOptions);
    };
    function buildInfoStatsTemplate() {
      return ('<div id="tagInfoStatsWindowTemplate" class="tagInfoStatsWindow"><div class="tagInfStHeader"><img class="tagInfStIcon" src="' + MOD_DIR + 'Img/SVG/tag-infoStatsIcon.svg"></img>{0}</div><hr><div class="tagInfStNav"><div class="tagInfStMoneyTab tagInfStTab" onclick="tagMod.infStMoneyTab();">{1}</div><div class="tagInfStPayrollTab tagInfStTab" onclick="tagMod.infStPayrollTab();">{2}</div><div class="tagInfStGamesTab tagInfStTab" onclick="tagMod.infStGamesTab();">{3}</div><div class="tagInfStConsoleTab tagInfStTab" onclick="tagMod.infStConsoleTab();">{4}</div></div><hr><div class="tagInfStStatContainer"><div class="tagInfStChartContainer"></div><div class="tagInfStChartOptsIcon icon-reorder" onclick="tagMod.showInfoStatsChartOptions();"></div><div class="tagChartOptionsSlide"><div class="tagInfStSlideOpt" onclick="tagMod.makeInfoChartWeekly();">{5}</div><hr><div class="tagInfStSlideOpt" onclick="tagMod.makeInfoChartMonthly();">{6}</div><hr><div class="tagInfStSlideOpt" onclick="tagMod.makeInfoChartAnnually();">{7}</div></div><div class="tagVR"></div></div></div>').format(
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
    __name(buildInfoStatsTemplate, "buildInfoStatsTemplate");
    function resetChartOptions() {
      const infoStatsWindow = $("#tagInfoStatsWindow");
      infoStatsWindow.find(".tagChartOptionsSlide").hide();
      infoStatsWindow.find(".tagInfStSlideOpt").removeClass("tagBoldFont");
      infoStatsWindow.find(".tagInfStSlideOpt").eq(0).addClass("tagBoldFont");
    }
    __name(resetChartOptions, "resetChartOptions");
    function selectChartGranularity(optionIndex, granularity) {
      const infoStatsWindow = $("#tagInfoStatsWindow");
      infoStatsWindow.find(".tagChartOptionsSlide").hide();
      infoStatsWindow.find(".tagInfStSlideOpt").removeClass("tagBoldFont");
      infoStatsWindow.find(".tagInfStSlideOpt").eq(optionIndex).addClass("tagBoldFont");
      chartGranularity = granularity;
      renderChart();
    }
    __name(selectChartGranularity, "selectChartGranularity");
    function selectSeriesTab(tabSelector, seriesKeys) {
      const selectedTab = $("#tagInfoStatsWindow").find(tabSelector);
      selectedTab.siblings(".tagInfStTab").removeClass("tagInfStTabSelected");
      selectedTab.addClass("tagInfStTabSelected");
      activeSeries = seriesKeys;
      renderChart();
    }
    __name(selectSeriesTab, "selectSeriesTab");
    function renderChart() {
      const chartContainer = $("#tagInfoStatsWindow").find(".tagInfStChartContainer");
      chartContainer.empty();
      chartContainer.html(
        '<canvas class="tagInfStChart"></canvas>' + '<div class="tm-info-stats-no-data" style="display: none">{0}</div>'.format(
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
    __name(renderChart, "renderChart");
    function buildChartOptions() {
      return {
        scaleLineColor: "rgba(20,20,20,.7)",
        scaleLabel: /* @__PURE__ */ __name(function(label) {
          return UI.getShortNumberString(label.value);
        }, "scaleLabel"),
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
        bezierCurve: false
      };
    }
    __name(buildChartOptions, "buildChartOptions");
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
    __name(ensureChartTheme, "ensureChartTheme");
    function createSeriesTheme(canvasContext, startColor, endColor, lineColor) {
      const gradient = canvasContext.createLinearGradient(0, 0, 0, 350);
      gradient.addColorStop(0, startColor);
      gradient.addColorStop(1, endColor);
      return {
        strokeColor: lineColor,
        pointColor: lineColor,
        gradient
      };
    }
    __name(createSeriesTheme, "createSeriesTheme");
    function buildChartData() {
      const startDate = tagMod.intToDate(GameManager.company.currentWeek - getChartRangeInWeeks());
      const chartLabels = [];
      const datasets = [];
      for (let seriesIndex = 0; seriesIndex < activeSeries.length; seriesIndex++) {
        let seriesData = tagMod.queryStat(activeSeries[seriesIndex], {
          granularity: chartGranularity,
          start: startDate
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
          data: values
        });
      }
      return {
        labels: chartLabels,
        datasets
      };
    }
    __name(buildChartData, "buildChartData");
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
    __name(getChartRangeInWeeks, "getChartRangeInWeeks");
  }
  __name(installInfoStats, "installInfoStats");

  // src/presentation/tag/staff.js
  function installStaff() {
    function renderStaffList(modalRoot, listContainer, staffMembers, options) {
      modalRoot.find(".staffWinTitle").text((options.title ? options.title : "Staff".localize()) + " (" + staffMembers.length + ")");
      listContainer.empty();
      for (let staffIndex = 0; staffIndex < staffMembers.length; staffIndex++) {
        const staffMember = staffMembers[staffIndex];
        const staffItem = tagMod.buildStaffItem(staffMember, options);
        staffItem.click(function(event) {
          listContainer.find(".tm-staff-item").removeClass("tm-staff-item-selected");
          $(event.currentTarget).addClass("tm-staff-item-selected");
          tagMod.showStaffSideMenu(modalRoot, staffMember, options);
        });
        listContainer.append(staffItem);
      }
    }
    __name(renderStaffList, "renderStaffList");
    $("#resources").append(
      '<div id="tagStaffModuleInfo" class="tagStaffModuleInfo"> <div class="tagStaffModuleInfoTitle tm-staff-name">Chizbe Joe</div> <hr> <div class="tagStaffModuleInfoSkills"> <div class="tagStaffModuleInfoSkillItem"> <div class="tagStaffModuleInfoSkillItemStat tagDesign"> <div class="tagStaffModuleInfoSkillItemHeader">{0}:</div> <div class="tagStaffModuleInfoSkillItemNum">0</div> <div class="tagStaffModuleInfoSkillItemHint">++</div> </div> </div> <div class="tagStaffModuleInfoSkillItem"> <div class="tagStaffModuleInfoSkillItemStat tagTech"> <div class="tagStaffModuleInfoSkillItemHeader">{1}:</div> <div class="tagStaffModuleInfoSkillItemNum">0</div> <div class="tagStaffModuleInfoSkillItemHint">++</div> </div> </div> <div class="tagStaffModuleInfoSkillItem"> <div class="tagStaffModuleInfoSkillItemStat tagSpeed"> <div class="tagStaffModuleInfoSkillItemHeader">{2}:</div> <div class="tagStaffModuleInfoSkillItemNum">0</div> <div class="tagStaffModuleInfoSkillItemHint">++</div> </div> </div> <div class="tagStaffModuleInfoSkillItem"> <div class="tagStaffModuleInfoSkillItemStat tagResearch"> <div class="tagStaffModuleInfoSkillItemHeader">{3}:</div> <div class="tagStaffModuleInfoSkillItemNum">0</div> <div class="tagStaffModuleInfoSkillItemHint">++</div> </div> </div> </div> <hr> <div class="tagStaffModuleInfoTitle">{4}</div> <hr> <div class="tagStaffModuleInfoSpec"> <div class="tagStaffModuleInfoSpecLeft"> <img class="tagStaffModuleInfoSpecIcon"></img> <div class="tagStaffModuleInfoSpecName">Engines</div> </div> <div class="tagStaffModuleInfoSpecButt" style="float: right !important;"> <img class="tagStaffModuleInfoSpecButtInner tagArrowLoop"  src="{5}Img/SVG/tag-arrowLoop.svg"></img> </div> </div> <hr> <div class="tagStaffModuleInfoPay"> <div class="tagStaffModuleInfoPayBox"> <div class="tagStaffModuleInfoPayTitle">{6}:</div> <div class="tagStaffModuleInfoPayNum">84,000</div> </div> </div> <hr> <div class="tagStaffModuleInfoActions"><div class="tagStaffModuleInfoSpecButt"> <img class="tagStaffModuleInfoSpecButtInner tagRndBottle" src="{5}Img/SVG/tag-rndBottleWhite.svg"></img> </div><div class="tagStaffModuleInfoSpecButt" onclick="tagMod.goOnVacationButt()"> <img class="tagStaffModuleInfoSpecButtInner tagBeachBall" src="{5}Img/SVG/tag-beachBall.svg"> </img> </div><div class="tagStaffModuleInfoSpecButt" onclick="tagMod.fireStaffButt()"> <img class="tagStaffModuleInfoSpecButtInner tagFlame" src="{5}Img/SVG/tag-flame.svg"> </img> </div> </div> </div>'.format(
        "Design".localize(),
        "Technology".localize(),
        "Speed".localize(),
        "Research".localize(),
        "Specialization".localize(),
        MOD_DIR,
        "Salary".localize()
      )
    );
    $("#resources").append(
      '<div id="tagStaffModuleTemplate"> <div class="tagStaffModuleList"> <div class="tagStaffWindowTitle"><img class="tagStaffModuleIcon" src="' + MOD_DIR + 'Img/SVG/tag-staffTrans.svg"></img><div class="staffWinTitle">Staff (25)</div></div> <hr> <div class="tagStaffStaffList"> </div> </div> </div>'
    );
    tagMod.showStaffSideMenu = function(modalRoot, staffMember, options) {
      if (options == null) {
        options = {};
      }
      modalRoot.find(".tagStaffModuleInfo").remove();
      const sidePanel = $("#tagStaffModuleInfo").clone();
      const specializationContainer = sidePanel.find(".tagStaffModuleInfoSpecLeft");
      specializationContainer.empty();
      if (!options.noSpecialization) {
        specializationContainer.append(tagMod.buildSpecialization(staffMember));
      }
      sidePanel.find(".tagStaffModuleInfoTitle").eq(0).text(staffMember.name);
      const skillsPanel = sidePanel.find(".tagStaffModuleInfoSkills");
      const designSkill = skillsPanel.find(".tagDesign");
      designSkill.find(".tagStaffModuleInfoSkillItemNum").text(Math.floor(500 * staffMember.designFactor).toString());
      designSkill.find(".tagStaffModuleInfoSkillItemHint").empty();
      const techSkill = skillsPanel.find(".tagTech");
      techSkill.find(".tagStaffModuleInfoSkillItemNum").text(Math.floor(500 * staffMember.technologyFactor).toString());
      techSkill.find(".tagStaffModuleInfoSkillItemHint").empty();
      const speedSkill = skillsPanel.find(".tagSpeed");
      speedSkill.find(".tagStaffModuleInfoSkillItemNum").text(Math.floor(500 * staffMember.speedFactor).toString());
      speedSkill.find(".tagStaffModuleInfoSkillItemHint").empty();
      const researchSkill = skillsPanel.find(".tagResearch");
      researchSkill.find(".tagStaffModuleInfoSkillItemNum").text(Math.floor(500 * staffMember.researchFactor).toString());
      researchSkill.find(".tagStaffModuleInfoSkillItemHint").empty();
      sidePanel.find(".tagStaffModuleInfoPayNum").text(UI.getShortNumberString(staffMember.salary));
      sidePanel.find(".tagStaffModuleInfoSpecButt").hide();
      if (options.acceptLabel != null) {
        sidePanel.find(".tagStaffModuleInfoActions").append('<div class="btn-tm-action btn-tm-accept">' + options.acceptLabel + "</div>");
        if (options.staffAvailable == null || !options.staffAvailable(staffMember)) {
          sidePanel.find(".btn-tm-accept").addClass("disabledButton");
        }
      }
      modalRoot.append(sidePanel);
      sidePanel.find(".btn-tm-accept").click(function(event) {
        if ($(event.currentTarget).hasClass("disabledButton")) {
          return;
        }
        if (options.acceptCallback) {
          options.acceptCallback(staffMember);
        }
        UI.closeModal();
      });
    };
    tagMod.buildStaffItem = function(staffMember, options) {
      if (options == null) {
        options = {};
      }
      const hasEfficiency = staffMember.efficiency != null;
      const staffItem = $(
        '<div class="tm-staff-item"><div class="tm-staff-item-top"></div><div class="tm-staff-item-middle"></div><div class="tm-staff-item-bottom"></div></div>'
      );
      const topRow = staffItem.find(".tm-staff-item-top");
      const middleRow = staffItem.find(".tm-staff-item-middle");
      const bottomRow = staffItem.find(".tm-staff-item-bottom");
      topRow.append('<div class="tm-staff-item-name"></div>');
      topRow.find(".tm-staff-item-name").text(staffMember.name);
      topRow.append(tagMod.buildSpecialization(staffMember));
      middleRow.append(
        '<div class="tm-staff-item-design"></div><div class="tm-staff-item-level"></div><div class="tm-staff-item-tech"></div>'
      );
      const designElement = middleRow.find(".tm-staff-item-design");
      const levelElement = middleRow.find(".tm-staff-item-level");
      const techElement = middleRow.find(".tm-staff-item-tech");
      designElement.text(
        "{0}: {1}".format("Design".localize(), tagMod.getFriendlyStat(staffMember.designFactor))
      );
      if (hasEfficiency) {
        levelElement.text(
          "{0} {1}".format("Level".localize(), LevelCalculator.getLevel(staffMember.experience))
        );
      }
      techElement.text(
        "{0}: {1}".format("Tech".localize(), tagMod.getFriendlyStat(staffMember.technologyFactor))
      );
      bottomRow.append('<div class="tm-staff-item-bar"></div>');
      const barContainer = bottomRow.find(".tm-staff-item-bar");
      if (hasEfficiency) {
        const energyPercent = tagMod.getFriendlyEfficiency(staffMember.efficiency);
        let energyClass = "";
        if (energyPercent < 25) {
          energyClass = "tm-staff-item-bar-energy-bad";
        } else if (energyPercent < 50) {
          energyClass = "tm-staff-item-bar-energy-warn";
        } else {
          energyClass = "tm-staff-item-bar-energy-good";
        }
        barContainer.append(
          '<div class="tm-staff-item-bar-inner tm-staff-item-bar-energy ' + energyClass + '" style="width: ' + energyPercent + '%;">' + "Energy".localize() + ": " + energyPercent + "%</div>"
        );
      } else {
        const skillTotal = staffMember.designFactor + staffMember.technologyFactor;
        barContainer.append(
          '<div class="tm-staff-item-bar-inner tm-staff-item-bar-design" style="width: ' + 100 * staffMember.designFactor / skillTotal + '%;"></div>'
        );
        barContainer.append(
          '<div class="tm-staff-item-bar-inner tm-staff-item-bar-tech" style="width: ' + 100 * staffMember.technologyFactor / skillTotal + '%;"></div>'
        );
      }
      if (options.staffAvailable != null && !options.staffAvailable(staffMember)) {
        staffItem.addClass("tm-staff-item-unavailable");
      }
      return staffItem;
    };
    tagMod.buildSpecialization = function(staffMember) {
      let specializationClass = "";
      let specializationLabel = "";
      if (staffMember.flags && Missions.getMissionWithId(staffMember.flags.expert) !== null) {
        const mission = Missions.getMissionWithId(staffMember.flags.expert);
        specializationClass = "specialization-" + mission.name.toLowerCase().replace(/[ \/]/g, "");
        specializationLabel = mission.name;
      } else {
        specializationClass = "specialization-none";
        specializationLabel = "No Specialization".localize();
      }
      return $(
        '<div class="specialization tm-staff-item-specialization ' + specializationClass + '">' + specializationLabel + "</div>"
      );
    };
    UI.showStaffList = function(options, onClose) {
      if (options == null) {
        options = {};
      }
      const modalRoot = $("#tagStaffModuleTemplate");
      renderStaffList(
        modalRoot,
        modalRoot.find(".tagStaffStaffList"),
        GameManager.company.staff,
        options
      );
      UI.showModalContent("#tagStaffModuleTemplate", {
        disableCheckForNotifications: false,
        close: true,
        onClose: /* @__PURE__ */ __name(function() {
          if (onClose) {
            onClose();
          }
        }, "onClose")
      });
    };
    UI.showHireStaff = function(notification, onClose) {
      const modalRoot = $("#tagStaffModuleTemplate");
      const applicants = UI._generateJobApplicants();
      renderStaffList(modalRoot, modalRoot.find(".tagStaffStaffList"), applicants, {
        title: "Hire Staff".localize(),
        acceptCallback: /* @__PURE__ */ __name(function(staffMember) {
          UI._hireStaff(staffMember);
        }, "acceptCallback"),
        acceptLabel: "Hire".localize()
      });
      UI.showModalContent("#tagStaffModuleTemplate", {
        disableCheckForNotifications: true,
        close: true,
        onClose: /* @__PURE__ */ __name(function() {
          GameManager.uiSettings.findStaffData = void 0;
          VisualsManager.refreshHiringButtons();
          GameManager.company.activeNotifications.remove(notification);
          GameManager.resume(true);
          if (onClose) {
            onClose();
          }
        }, "onClose")
      });
    };
    tagMod.patch(UI, "showFindStaffWindow", function() {
      const filterItems = $("#findStaffDialog .findStaffFilters .selectableGameFeatureItem");
      filterItems.slice(0, 1).addClass("tm-icon tm-icon-lg tm-icon-gear-tech");
      filterItems.slice(1, 2).addClass("tm-icon tm-icon-lg tm-icon-game-controller-purple");
      filterItems.slice(2, 3).addClass("tm-icon tm-icon-lg tm-icon-pencil");
    });
  }
  __name(installStaff, "installStaff");

  // src/presentation/tag/training.js
  function installTraining() {
    {
      const template = $("#trainingOverlayTemplate");
      template.find(".trainingInnerBorder").remove();
      const content = template.find(".trainingContent");
      const skillKeys = ["D", "T", "S", "R"];
      for (let skillIndex = 0; skillIndex < skillKeys.length; skillIndex++) {
        let skillKey = skillKeys[skillIndex];
        content.append(
          '<div class="tm-training-overlay tm-training-overlay-' + skillKey + '"><div class="tm-training-overlay-left tm-icon tm-icon-' + skillKey + '"></div><div class="tm-training-overlay-right"></div></div>'
        );
        content.find(
          ".training" + skillKey + ".trainingColumnLeft, .training" + skillKey + ".trainingColumnRight"
        ).appendTo(
          "#trainingOverlayTemplate .tm-training-overlay-" + skillKey + " .tm-training-overlay-left"
        );
        content.find(".training" + skillKey + ".trainingGain").appendTo(
          "#trainingOverlayTemplate .tm-training-overlay-" + skillKey + " .tm-training-overlay-right"
        );
      }
    }
    tagMod.patch(
      UI,
      "showTrainingMenu",
      function() {
        $("#researchMenu").addClass("tm-training-menu");
      },
      function() {
        const trainingMenu = $("#researchMenu");
        trainingMenu.find(".staffInfoPanel").remove();
        const selectedStaff = GameManager.company.staff.first(function(staffMember) {
          return staffMember.id === GameManager.uiSettings.selectedChar;
        });
        tagMod.showStaffSideMenu(trainingMenu, selectedStaff);
        const specializationTabMerge = {};
        specializationTabMerge["Specialization".localize()] = "Specialization".localize();
        specializationTabMerge["Specialists".localize()] = "Specialization".localize();
        specializationTabMerge["Special".localize()] = "Specialization".localize();
        tagMod.convertSelectList(trainingMenu.find("#researchButtonContainer"), {
          tabs: true,
          tabMerge: specializationTabMerge
        });
        $("#researchMenu .selectableGameFeatureItem").on("click", function(event) {
          const trainingName = $(event.currentTarget).find(".tm-select-content-label").text().trim();
          const training = Training.getAvailableTraining(selectedStaff).first(function(candidate) {
            return candidate.name.indexOf(trainingName) == 0;
          });
          if (Knowledge.hasTrainingKnowledge(training) && GameManager.areHintsEnabled() && training.isSkillTraining) {
            $(
              "#researchMenu .tagStaffModuleInfoSkillItemStat.tagDesign .tagStaffModuleInfoSkillItemHint"
            ).text(tagMod.getHint(training.dF));
            $(
              "#researchMenu .tagStaffModuleInfoSkillItemStat.tagTech .tagStaffModuleInfoSkillItemHint"
            ).text(tagMod.getHint(training.tF));
            $(
              "#researchMenu .tagStaffModuleInfoSkillItemStat.tagSpeed .tagStaffModuleInfoSkillItemHint"
            ).text(tagMod.getHint(training.sF));
            $(
              "#researchMenu .tagStaffModuleInfoSkillItemStat.tagResearch .tagStaffModuleInfoSkillItemHint"
            ).text(tagMod.getHint(training.rF));
          } else {
            $(
              "#researchMenu .tagStaffModuleInfoSkillItemStat.tagDesign .tagStaffModuleInfoSkillItemHint"
            ).text("");
            $(
              "#researchMenu .tagStaffModuleInfoSkillItemStat.tagTech .tagStaffModuleInfoSkillItemHint"
            ).text("");
            $(
              "#researchMenu .tagStaffModuleInfoSkillItemStat.tagSpeed .tagStaffModuleInfoSkillItemHint"
            ).text("");
            $(
              "#researchMenu .tagStaffModuleInfoSkillItemStat.tagResearch .tagStaffModuleInfoSkillItemHint"
            ).text("");
          }
        });
      }
    );
    tagMod.patch(
      UI,
      "showResearchMenu",
      function() {
        $("#researchMenu").removeClass("tm-training-menu");
      },
      function() {
        const researchContainer = $("#researchMenu #researchButtonContainer");
        tagMod.convertSelectList(researchContainer);
        researchContainer.find(".featureSelectionCategoryHeading").slice(0, 1).remove();
        $('<div class="tm-modal-section"></div>').insertAfter(
          "#researchMenu > .windowBorder > .windowTitle"
        );
        $("#researchMenu .tm-modal-section").append(
          researchContainer.find(".pickTopicButton").addClass("tm-icon tm-icon-bordered tm-icon-newtopic")
        );
        $("#researchButtonContainer .selectableGameFeatureItem").click(function() {
          tagMod.convertSelectItemContent($("#researchMenu .pickTopicButton"));
        });
      }
    );
  }
  __name(installTraining, "installTraining");

  // src/presentation/tag/marketing.js
  function installMarketing() {
    tagMod.patch(UI, "showMarketingList", function() {
      tagMod.setupSingleContainerListDisplay(
        $("#marketingPicker .dialogScreen1ContentContainer"),
        Missions.MarketingMissions,
        function(mission) {
          const detailPanel = $(
            '<div class="tm-list-content rsActiveSlide"><img class="tm-marketing-select-img" /><div class="tm-marketing-select-title marketingTitle"></div><div class="tm-marketing-select-desc"></div><div class="tm-marketing-select-cost"></div></div>'
          );
          const imageElement = detailPanel.find(".tm-marketing-select-img");
          const titleElement = detailPanel.find(".tm-marketing-select-title");
          const descriptionElement = detailPanel.find(".tm-marketing-select-desc");
          const costElement = detailPanel.find(".tm-marketing-select-cost");
          let imageSuffix = "";
          switch (mission.shortName) {
            case "Magazines".localize():
              imageSuffix = "mag";
              break;
            case "Magazines & Demos".localize():
              imageSuffix = "small";
              break;
            case "Small Campaign".localize():
              imageSuffix = "med";
              break;
            case "Large Campaign".localize():
              imageSuffix = "large";
              break;
          }
          imageElement.attr("src", MOD_DIR + "Img/Badges/marketing-" + imageSuffix + "-camp.png");
          titleElement.text(mission.name);
          descriptionElement.text(mission.description);
          costElement.text("Costs: {0}".localize().format(UI.getShortNumberString(mission.cost)));
          return detailPanel;
        }
      );
    });
  }
  __name(installMarketing, "installMarketing");

  // src/presentation/tag/convention.js
  function installConventions() {
    tagMod.patch(UI, "showConferenceBoothList", function() {
      $("#conferenceBoothPicker .okButton").replaceWith(
        '<div class="okButton selectorButton windowMainActionButton windowLargeOkButton btn-tm-action">' + "Choose".localize() + "</div>"
      );
      $("#conferenceBoothPicker .okButton").clickExcl(function() {
        Sound.click();
        const boothName = $("#conferenceBoothPicker .boothTitle").text().trim();
        const selectedBooth = GameManager.company.booths.first(function(booth) {
          return booth.name == boothName;
        });
        if (GameManager.company.cash >= selectedBooth.cost) {
          GameManager.company.conferenceStandFactor = selectedBooth.standFactor;
          GameManager.company.adjustCash(-selectedBooth.cost, selectedBooth.name);
          UI.closeModal();
        } else {
          $("#conferenceBoothPicker .okButton").effect("shake", { times: 2, distance: 5 }, 50);
        }
      });
      tagMod.setupSingleContainerListDisplay(
        $("#conferenceBoothPicker .dialogScreen1ContentContainer"),
        GameManager.company.booths,
        function(booth) {
          const detailPanel = $(
            '<div class="tm-list-content"><img class="tm-convention-select-img" /><div class="tm-marketing-select-title boothTitle"></div><div class="tm-marketing-select-desc"></div><div class="tm-marketing-select-cost"></div></div>'
          );
          const imageElement = detailPanel.find(".tm-convention-select-img");
          const titleElement = detailPanel.find(".tm-marketing-select-title");
          const descriptionElement = detailPanel.find(".tm-marketing-select-desc");
          const costElement = detailPanel.find(".tm-marketing-select-cost");
          let imageSuffix = "";
          switch (booth.name) {
            case "Small Booth".localize():
            case "Medium Booth".localize():
            case "Large Booth".localize():
            case "Custom".localize():
              imageSuffix = "big";
              break;
          }
          imageElement.attr("src", MOD_DIR + "Img/Badges/" + imageSuffix + "-convention-static.png");
          titleElement.text(booth.name);
          descriptionElement.text(booth.description);
          costElement.text("Costs: {0}".localize().format(UI.getShortNumberString(booth.cost)));
          return detailPanel;
        },
        function(booth) {
          return booth.description !== "";
        }
      );
    });
    tagMod.patch(UI, "_startGameConferenceAnimations", function() {
      if (!TechTycoon.getDataStore("TAGMod").settings["insta-convention"]) {
        return;
      }
      const activeTweens = FlippingCounter._activeUITweens;
      for (let tweenIndex = 0; tweenIndex < activeTweens.length; tweenIndex++) {
        activeTweens[tweenIndex].tick(1e9);
      }
    });
  }
  __name(installConventions, "installConventions");

  // src/presentation/tag/contracts.js
  function installContracts() {
    function buildRequirementRow(label, value) {
      return $(
        '<div class="tm-contract-requirement-item"><div class="tm-contract-requirement-item-label">' + label + ':</div><div class="tm-contract-requirement-item-value">' + value + "</div></div>"
      );
    }
    __name(buildRequirementRow, "buildRequirementRow");
    function getPublisherName(description) {
      return description.substr("Publisher: {0}".localize().format("").length);
    }
    __name(getPublisherName, "getPublisherName");
    tagMod.patch(UI, "showFindContractWorkMenu", function() {
      const modalContainer = $("#findContractWorkWindow").parent();
      modalContainer.css("width", "500px").css("left", parseInt(modalContainer.css("left")) + 50 + "px");
      let gameContracts = null;
      const availableContracts = ProjectContracts.getAvailable(
        GameManager.company,
        GameManager.uiSettings.selectedContractType
      );
      if (GameManager.uiSettings.selectedContractType == "generic") {
        gameContracts = availableContracts;
        tagMod.setupSingleContainerListDisplay(
          $("#contractSliderContainer"),
          gameContracts,
          function(contract, contractIndex) {
            const detailPanel = $(
              '<div class="tm-list-content"><div class="tm-contract-title"></div><div class="tm-contract-desc"></div><div class="tm-contract-point-reqs pointDisplayContainer"></div><div class="tm-contract-requirements"></div></div>'
            );
            const titleElement = detailPanel.find(".tm-contract-title");
            const descriptionElement = detailPanel.find(".tm-contract-desc");
            const pointsElement = detailPanel.find(".tm-contract-point-reqs");
            const requirementsElement = detailPanel.find(".tm-contract-requirements");
            titleElement.text(contract.name);
            descriptionElement.text(contract.description);
            if (contract.size === "enterprise") {
              detailPanel.addClass("tm-enterprise-detail");
              titleElement.prepend(
                $('<div class="tm-contract-tier"></div>').append(
                  '<span class="tag-core-medallion tag-glyph-enterprise" aria-hidden="true"></span>'
                ).append($("<span></span>").text("Enterprise Contract".localize("contract tier")))
              );
            }
            if (contract.requiredD) {
              pointsElement.append(
                '<div class="pointsDisplay designPoints pointsShowLabel">' + contract.requiredD + "</div>"
              );
            }
            if (contract.requiredT) {
              pointsElement.append(
                '<div class="pointsDisplay technologyPoints pointsShowLabel">' + contract.requiredT + "</div>"
              );
            }
            if (contract.weeksToFinish) {
              requirementsElement.append(
                buildRequirementRow(
                  "Time".localize(),
                  "{0} Weeks".localize().format(contract.weeksToFinish)
                )
              );
            }
            if (contract.payment) {
              requirementsElement.append(
                buildRequirementRow(
                  "Pay".localize(),
                  '<div class="green">' + UI.getShortNumberString(contract.payment) + "</div>"
                )
              );
            }
            if (contract.penalty) {
              requirementsElement.append(
                buildRequirementRow(
                  "Penalty".localize(),
                  '<div class="red">' + UI.getShortNumberString(contract.penalty) + "</div>"
                )
              );
            }
            detailPanel.append('<div class="cardId" style="display:none">' + contractIndex + "</div>");
            return detailPanel;
          },
          function(contract, contractIndex) {
            if (contract.size !== "enterprise") return true;
            return $(
              '<div class="btn-tm-action btn-tm-action-light btn-tm-list-select tm-enterprise-list-item"></div>'
            ).toggleClass("selected", contractIndex === 0).append('<span class="tag-core-medallion tag-glyph-enterprise" aria-hidden="true"></span>').append($("<span></span>").text(contract.name));
          }
        );
      } else {
        gameContracts = availableContracts;
        const sidePanelContainer = $("#findContractWorkWindow").parent();
        sidePanelContainer.append(
          '<div class="tm-modal-side-panel tm-modal-side-panel-left"><div class="tm-modal-title">{0}</div><div class="tm-contract-game-list tm-modal-side-panel-content"></div></div>'.format(
            "Game Contracts".localize()
          )
        );
        $("#findContractWorkWindow .windowTitle").removeClass("windowTitle").addClass("tm-modal-title has-subtitle").html('<div class="tm-modal-title-main"></div><div class="tm-modal-title-sub"></div>');
        tagMod.setupListDisplay(
          sidePanelContainer.find(".tm-contract-game-list"),
          $("#contractSliderContainer"),
          gameContracts,
          function(contract, contractIndex) {
            const publisherName = getPublisherName(contract.description);
            const gameSizeLabel = contract.gameSize ? General.getGameSizeLabel(contract.gameSize) : "Any".localize();
            const platformLabel = contract.platform ? contract.platform : "Any".localize();
            contract.disabled = false;
            $("#findContractWorkWindow .tm-modal-title-main").text(contract.name);
            $("#findContractWorkWindow .tm-modal-title-sub").text(publisherName);
            const detailPanel = $(
              '<div class="tm-list-content"><div class="tm-contract-row"><div class="tm-contract-rating"></div><div class="tm-contract-pitch"></div></div><div class="tm-contract-row"><div class="tm-contract-req-aud"><div class="tm-contract-row-title">{0}</div><div class="tm-contract-requirements"></div><div class="tm-contract-audience"></div></div><div class="tm-contract-platforms-wrapper"><div class="tm-contract-row-title">{1}</div><div class="tm-contract-platforms"></div></div></div></div>'.format("Conditions".localize(), "Platforms".localize())
            );
            const ratingElement = detailPanel.find(".tm-contract-rating");
            const pitchElement = detailPanel.find(".tm-contract-pitch");
            const requirementsElement = detailPanel.find(".tm-contract-requirements");
            const audienceElement = detailPanel.find(".tm-contract-audience");
            const platformsElement = detailPanel.find(".tm-contract-platforms");
            generateReviewCircle(ratingElement, 120, contract.minScore, true, ["#408400", "#a5cf00"]);
            pitchElement.html(
              UI.getHtmlText(
                "Dear {0},\n\nWe here at {1} have an offer to help develop a {2} {3} game on {4} platform for {5} royalties.\n\nThank You.".localize().format(
                  GameManager.company.name,
                  publisherName,
                  gameSizeLabel,
                  contract.genre != null ? contract.genre : "",
                  platformLabel,
                  tagMod.toPercent(contract.royaltyRate)
                )
              )
            );
            if (contract.topic) {
              const topic = Topics.topics.first(function(candidate) {
                return candidate.id === contract.topic;
              });
              const topicRow = buildRequirementRow("Topic".localize(), contract.topic);
              requirementsElement.append(topicRow);
              if (GameManager.company.topics.indexOf(topic) == -1) {
                topicRow.find(".tm-contract-requirement-item-value").append(' <span class="red">(Not Avail.)</span>'.localize());
                contract.disabled = true;
              }
            }
            if (contract.genre) {
              requirementsElement.append(buildRequirementRow("Genre".localize(), contract.genre));
            }
            requirementsElement.append(buildRequirementRow("Game Size".localize(), gameSizeLabel));
            requirementsElement.append(
              buildRequirementRow(
                "Royalties".localize(),
                '<div class="green">' + tagMod.toPercent(contract.royaltyRate) + "</div>"
              )
            );
            if (contract.payment) {
              requirementsElement.append(
                buildRequirementRow(
                  "Up-front Pay".localize(),
                  '<div class="red">' + UI.getShortNumberString(contract.payment) + "</div>"
                )
              );
            }
            if (contract.penalty) {
              requirementsElement.append(
                buildRequirementRow(
                  "Penalty".localize(),
                  '<div class="red">' + UI.getShortNumberString(contract.penalty) + "</div>"
                )
              );
            }
            if (contract.gameAudience) {
              const audienceImage = MOD_DIR + "Img/Ratings/" + contract.gameAudience + ".png";
              audienceElement.append('<img class="tm-audience-rating" src="' + audienceImage + '" />');
            }
            if (contract.platform) {
              const platform = Platforms.allPlatforms.first(function(candidate) {
                return candidate.id === contract.platform;
              });
              if (platform) {
                const platformImage = Platforms.getPlatformImage(
                  platform,
                  GameManager.company.currentWeek
                );
                const hasLicense = GameManager.company.licencedPlatforms.indexOf(platform) != -1;
                let platformName = platform.name;
                if (!hasLicense) {
                  platformName += " <span class='red'>({0})</span>".format("No License".localize());
                  contract.disabled = true;
                  contract.tryEnable = function(callback) {
                    if (contract.topic) {
                      const requiredTopic = Topics.topics.first(function(candidate) {
                        return candidate.id === contract.topic;
                      });
                      if (GameManager.company.topics.indexOf(requiredTopic) == -1) {
                        return false;
                      }
                    }
                    UI.buyPlatform(platform.name, callback);
                    return false;
                  };
                }
                platformsElement.append(
                  '<div class="tm-platform"><div class="tm-platform-img"><img src="' + platformImage + '" /></div><div class="tm-platform-label">' + platformName + "</div></div>"
                );
              }
            } else {
              platformsElement.append(
                '<div class="tm-platform"><div class="tm-platform-img"><img src="./images/platforms/any.png" /></div><div class="tm-platform-label">{0}</div></div>'.format(
                  "Any".localize()
                )
              );
            }
            detailPanel.append('<div class="cardId" style="display:none">' + contractIndex + "</div>");
            return detailPanel;
          },
          function(contract, listIndex) {
            const listItem = $(
              '<div class="btn-tm-action btn-tm-action-light btn-tm-list-select' + (listIndex == 0 ? " selected" : "") + ' tm-game-item"><div class="tm-game-item-rating"></div><div class="tm-game-item-title-wrapper"><div class="tm-game-item-title"></div><div class="tm-game-item-subtitle"></div></div><div class="tm-game-item-platform"></div></div>'
            );
            const ratingElement = listItem.find(".tm-game-item-rating");
            const titleElement = listItem.find(".tm-game-item-title");
            const subtitleElement = listItem.find(".tm-game-item-subtitle");
            const platformElement = listItem.find(".tm-game-item-platform");
            const publisherName = getPublisherName(contract.description);
            generateReviewCircle(ratingElement, 50, contract.minScore, true, ["#408400", "#a5cf00"]);
            titleElement.text(contract.name);
            subtitleElement.text(publisherName);
            if (contract.platform) {
              const platform = Platforms.allPlatforms.first(function(candidate) {
                return candidate.id === contract.platform;
              });
              if (platform) {
                const platformImage = Platforms.getPlatformImage(
                  platform,
                  GameManager.company.currentWeek
                );
                platformElement.html('<img src="' + platformImage + '" />');
              }
            } else {
              platformElement.html('<img src="./images/platforms/any.png" />');
            }
            return listItem;
          }
        );
      }
      const contractWindow = $("#findContractWorkWindow");
      contractWindow.find(".okButton").addClass("tag-glyph-action tag-glyph-check");
      contractWindow.find(".okButton").clickExclOnce(function() {
        Sound.click();
        const selectedIndex = $("#findContractWorkWindow").find(".cardId").text();
        if (selectedIndex == null) {
          return;
        }
        const selectedContract = gameContracts[parseInt(selectedIndex, 10)];
        if (!selectedContract) {
          return;
        }
        if (selectedContract.disabled) {
          if (selectedContract.tryEnable) {
            selectedContract.tryEnable(function() {
              contractWindow.dialog("close");
              GameManager.startContract(selectedContract);
            });
          } else {
            contractWindow.find(".okButton").parent().effect("shake", { times: 2, distance: 5 }, 50);
          }
          return;
        }
        contractWindow.dialog("close");
        GameManager.startContract(selectedContract);
      });
    });
  }
  __name(installContracts, "installContracts");

  // src/presentation/tag/rnd.js
  function installResearchAndDevelopment() {
    tagMod.patch(UI, "showGenericProjectWindow", function(projectType) {
      const company = GameManager.company;
      const projects = General.getAvailableProjects(company, projectType);
      if (!projects || projects.length === 0) {
        return;
      }
      const modalContainer = $("#genericProjectMenu").parent();
      modalContainer.append(
        '<div class="tm-modal-side-panel tm-modal-side-panel-right"><div class="tm-modal-title tm-rnd-title"></div><div class="tm-rnd-details tm-modal-side-panel-content"></div></div>'
      );
      tagMod.moveModal(modalContainer, -80, 0);
      $("#genericProjectMenu").append(
        '<div class="projectSlider" style="display: none;"><div class="rsActiveSlide"><div class="projectTitle"></div></div></div>'
      );
      tagMod.setupListDisplay(
        modalContainer.find(".genericProjectSliderContainer"),
        modalContainer.find(".tm-rnd-details"),
        projects,
        function(project) {
          modalContainer.find(".tm-modal-side-panel-right .tm-rnd-title").text(project.name);
          const detailPanel = $(
            '<div class="tm-project-details"><div class="tm-project-details-points"></div><div class="tm-project-details-desc"></div></div>'
          );
          detailPanel.find(".tm-project-details-points").text("Points: {0}".localize().format(project.pointsCost));
          detailPanel.find(".tm-project-details-desc").text(project.description);
          $("#genericProjectMenu .projectTitle").text(project.name);
          return detailPanel;
        },
        function(project, listIndex) {
          const listItem = $(
            '<div class="tm-project btn-tm-list-select' + (listIndex == 0 ? " selected" : "") + '"><div class="tm-project-img"></div><div class="tm-project-label"></div></div>'
          );
          const iconFile = project.iconUri.substr(project.iconUri.lastIndexOf("/") + 1);
          listItem.find(".tm-project-img").html('<img src="' + MOD_DIR + "Img/RnD/" + iconFile + '" />');
          listItem.find(".tm-project-label").text(project.name);
          return listItem;
        }
      );
    });
  }
  __name(installResearchAndDevelopment, "installResearchAndDevelopment");

  // src/presentation/tag/hardware.js
  function installHardware() {
    tagMod.getAvailableConsoleImages = function() {
      let generation;
      let images = [];
      for (generation = 1; generation < 5; generation++) {
        if (!GameManager.company.flags["console" + generation + "Used"]) {
          if (generation === 4) {
            images = images.concat([
              "CustomPlatform" + generation + "V1.png",
              "CustomPlatform" + generation + "V2.png"
            ]);
          } else {
            images = images.concat([
              "CustomPlatform" + generation + "V1.png",
              "CustomPlatform" + generation + "V2.png",
              "CustomPlatform" + generation + "V3.png"
            ]);
          }
        }
        if (images.length === 6) {
          break;
        }
      }
      if (images.length !== 0) {
        return images;
      }
      for (generation = 1; generation < 5; generation++) {
        GameManager.company.flags["console" + generation + "Used"] = void 0;
      }
      return tagMod.getAvailableConsoleImages();
    };
    tagMod.patch(UI, "showDevelopConsoleMenu", function() {
      const consoleVariants = tagMod.getAvailableConsoleImages();
      for (let variantIndex = 0; variantIndex < consoleVariants.length; variantIndex++) {
        consoleVariants[variantIndex] = {
          name: "Variation {0}".localize().format(variantIndex + 1),
          img: consoleVariants[variantIndex]
        };
      }
      function updateConsoleCostLabel() {
        const costLabel = $("#createConsoleMenu .windowCostLabel");
        const costValue = costLabel.text().trim().substr("Cost: {0}".localize().format("").length);
        costLabel.html("Cost: {0}".localize().format('<span class="tm-cr">' + costValue + "</span>"));
      }
      __name(updateConsoleCostLabel, "updateConsoleCostLabel");
      tagMod.setupSingleContainerListDisplay(
        $("#createConsoleMenu .consoleSliderContainer"),
        consoleVariants,
        function(variant) {
          const variantPanel = $(
            '<div class="tm-console-variant-content rsActiveSlide"><img class="tm-console-img" /></div>'
          );
          variantPanel.find(".tm-console-img").attr("src", "images/platforms/superb/" + variant.img);
          return variantPanel;
        }
      );
      $("#createConsoleMenu .dialogNextButton")[0].addEventListener(
        "click",
        function() {
          setTimeout(function() {
            tagMod.convertSelectList($("#createConsoleMenu .dialogScreen2 .featureSelectionContainer"));
          }, 0);
        },
        true
      );
      $("#createConsoleMenu").on("click", updateConsoleCostLabel);
      $("#createConsoleMenu .budgetSlider").on("slide", function() {
        setTimeout(updateConsoleCostLabel, 0);
      });
      updateConsoleCostLabel();
    });
    tagMod.patch(GameManager, "finishCustomConsole", function(consoleDefinition) {
      if (consoleDefinition.id !== "custom console") {
        return;
      }
      const modData = TechTycoon.getDataStore("TAGMod").data;
      const latestConsole = GameManager.company.licencedPlatforms[GameManager.company.licencedPlatforms.length - 1];
      const featureIds = consoleDefinition.features;
      const featureDefinitions = featureIds.map((featureId) => {
        return General.getAvailableFeaturesForConsole().find((feature) => {
          return feature.id == featureId;
        });
      });
      if (modData.consoles == null) {
        modData.consoles = {};
      }
      modData.consoles[latestConsole.id] = {
        features: featureIds,
        featureCost: featureDefinitions.sum(function(feature) {
          return 100 * Research.getEngineCost(feature);
        })
      };
    });
  }
  __name(installHardware, "installHardware");

  // src/presentation/tag/core-dialogs.js
  function installCoreDialogs() {
    const releaseDialog = $("#releasePlanningDialog");
    releaseDialog.find(".releasePlanningSection").addClass("tm-modal-section");
    releaseDialog.find(".releaseModeButton, .cancelReleasePlanningButton").removeClass("whiteButton").addClass("btn-tm-action btn-tm-action-light");
    releaseDialog.find(".confirmReleasePlanningButton").removeClass("orangeButton").addClass("btn-tm-action btn-tm-action-success");
    const workstationDialogs = $(
      "#buyWorkstationDialog, #workstationDialog, #workstationQuickUpgradeDialog"
    );
    workstationDialogs.find(".workstationConfirmButton, .workstationUpgradeButton, .confirmActionButton").removeClass("orangeButton").addClass("btn-tm-action btn-tm-action-success");
    workstationDialogs.find(".cancelActionButton").removeClass("whiteButton btn-tm-action-danger").addClass("btn-tm-action btn-tm-action-light");
    tagMod.patch(UI, "showWorkstationWindow", function() {
      $(
        "#workstationDialog .workstationQuickUpgradeButton, #workstationDialog .workstationChangeChassisButton"
      ).removeClass("orangeButton").addClass("btn-tm-action btn-tm-action-light");
    });
    $(".notificationSkipButton, .skipButton").removeClass("whiteButton").addClass("btn-tm-action btn-tm-action-light tag-glyph-action tag-glyph-skip");
  }
  __name(installCoreDialogs, "installCoreDialogs");

  // src/presentation/tag/mainmenu.js
  function installMainMenu() {
    let isTagMainMenuOpen = false;
    const mainMenuIcons = [
      { cls: "continueButton", img: "chevron.png" },
      { cls: "newButton", img: "plus.png" },
      { cls: "saveButton", img: "save.png" },
      { cls: "loadButton", img: "load.png" },
      { cls: "settingsButton", img: "gear.png" },
      { cls: "modsButton", img: "mods.png" },
      { cls: "highscoreButton", img: "star.png" },
      { cls: "achievementsButton", img: "badge.png" },
      { cls: "helpButton", img: "questionmark.png" },
      { cls: "exitButton", img: "x.png" }
    ];
    moveMainMenuIntoSplash();
    prependMainMenuIcons(mainMenuIcons);
    installMainMenuToggle();
    tagMod.showMainMenu = openTagMainMenu;
    tagMod.closeMainMenu = closeTagMainMenu;
    bindFloatingPanelClose();
    function moveMainMenuIntoSplash() {
      $("#mainMenu").appendTo("#splashScreen");
      $("#mainMenu").removeClass("windowBorder tallWindow").show();
    }
    __name(moveMainMenuIntoSplash, "moveMainMenuIntoSplash");
    function prependMainMenuIcons(icons) {
      for (let iconIndex = 0; iconIndex < icons.length; iconIndex++) {
        let icon = icons[iconIndex];
        $("#mainMenu ." + icon.cls).prepend(
          '<div class="iconContainer"><img src="' + MOD_DIR + "Img/MainMenuIcons/" + icon.img + '"></div>'
        );
      }
    }
    __name(prependMainMenuIcons, "prependMainMenuIcons");
    function installMainMenuToggle() {
      UI.toggleMainMenu = function() {
        if (UI.isMainMenuDisabled()) return;
        if (isTagMainMenuOpen) {
          if (GameManager.company) {
            closeTagMainMenu();
            GameManager.resume(true, true);
          }
          return;
        }
        openTagMainMenu();
      };
    }
    __name(installMainMenuToggle, "installMainMenuToggle");
    function openTagMainMenu() {
      UI.closePanels();
      const menu = $("#mainMenu");
      bindContinueButton(menu);
      bindNewButton(menu);
      bindSaveButton(menu);
      bindLoadButton(menu);
      bindPanelButtons(menu);
      bindExitButton(menu);
      showSplashLayer();
      GameManager.pause(true, true);
      isTagMainMenuOpen = true;
    }
    __name(openTagMainMenu, "openTagMainMenu");
    function bindContinueButton(menu) {
      const continueButton = menu.find(".continueButton");
      if (GameManager.company || SplashScreen.isVisible() && GameManager.getGameToContinue()) {
        continueButton.removeClass("disabled");
        continueButton.clickExclOnce(function() {
          Sound.click();
          closeTagMainMenu();
          if (GameManager.company) GameManager.resume(true, true);
          else GameManager.continueGame();
        });
      } else {
        continueButton.addClass("disabled");
        continueButton.clickExclOnce();
      }
    }
    __name(bindContinueButton, "bindContinueButton");
    function bindNewButton(menu) {
      menu.find(".newButton").clickExclOnce(function() {
        Sound.click();
        GameManager.resume(true, true);
        if (!SplashScreen.isVisible()) UI.hideAboutBadge();
        closeTagMainMenu();
        GameManager.startNewGame();
      });
    }
    __name(bindNewButton, "bindNewButton");
    function bindSaveButton(menu) {
      const saveButton = menu.find(".saveButton");
      if (GameManager.company) {
        saveButton.removeClass("disabled");
        saveButton.clickExclOnce(function() {
          Sound.click();
          closeTagMainMenu();
          GameManager.saveActualGame();
          GameManager.resume(true, true);
        });
      } else {
        saveButton.addClass("disabled");
        saveButton.clickExclOnce();
      }
    }
    __name(bindSaveButton, "bindSaveButton");
    function bindLoadButton(menu) {
      menu.find(".loadButton").off("click.tagMenu").on("click.tagMenu", function() {
        Sound.click();
        GameManager.openLoadView();
        $("#loadViewContent").off("click.tagMenu", ".loadSaveButton").on("click.tagMenu", ".loadSaveButton", function() {
          closeTagMainMenu();
        });
      });
    }
    __name(bindLoadButton, "bindLoadButton");
    function bindPanelButtons(menu) {
      menu.find(".highscoreButton").clickExclOnce(function() {
        Sound.click();
        UI.toggleHighScorePanel();
      });
      menu.find(".achievementsButton").clickExclOnce(function() {
        Sound.click();
        UI.toggleAchievementPanel();
      });
      menu.find(".settingsButton").off("click.tagMenu").on("click.tagMenu", function() {
        Sound.click();
        UI.toggleSettingsPanel();
      });
      const modsButton = menu.find(".modsButton").off("click.tagMenu");
      if (!PlatformShim.ISWIN8 && (PlatformShim.IS_MOBILE_WEBVIEW || PlatformShim.hasNode && PlatformShim.hasNode())) {
        modsButton.show().on("click.tagMenu", function() {
          Sound.click();
          UI.toggleModsPanel();
        });
      } else {
        modsButton.hide();
      }
      menu.find(".helpButton").off("click.tagMenu").on("click.tagMenu", function() {
        Sound.click();
        UI.toggleHelpPanel();
      });
      menu.find(".version").text((GameFlags.G782 ? "V" : "v") + PlatformShim.getVersion());
    }
    __name(bindPanelButtons, "bindPanelButtons");
    function bindExitButton(menu) {
      const exitButton = menu.find(".exitButton");
      if (PlatformShim.ISWIN8 || !PlatformShim.hasNode || !PlatformShim.hasNode()) {
        exitButton.hide();
      } else {
        exitButton.clickExclOnce(function() {
          Sound.click();
          window.close();
        });
      }
    }
    __name(bindExitButton, "bindExitButton");
    function showSplashLayer() {
      $("#splashScreen").stop(true, true).fadeIn("slow");
      $("body").removeClass("splash-screen-closed");
    }
    __name(showSplashLayer, "showSplashLayer");
    function closeTagMainMenu() {
      $("#splashScreen").stop(true, true).fadeOut("slow");
      $("body").addClass("splash-screen-closed");
      isTagMainMenuOpen = false;
    }
    __name(closeTagMainMenu, "closeTagMainMenu");
    function bindFloatingPanelClose() {
      $("#achievementsPanel, #highScorePanel").click(function() {
        const menu = $("#mainMenu");
        if (UI._isAchievementsPanelVisible) {
          UI.toggleAchievementPanel();
          if (GameManager.company) closeTagMainMenu();
          else
            menu.find(".achievementsButton").clickExclOnce(function() {
              Sound.click();
              UI.toggleAchievementPanel();
            });
        }
        if (UI._isHighScorePanelVisible) {
          UI.toggleHighScorePanel();
          if (GameManager.company) closeTagMainMenu();
          else
            menu.find(".highscoreButton").clickExclOnce(function() {
              Sound.click();
              UI.toggleHighScorePanel();
            });
        }
      });
    }
    __name(bindFloatingPanelClose, "bindFloatingPanelClose");
  }
  __name(installMainMenu, "installMainMenu");

  // src/presentation/tag/index.js
  var readyPromise;
  function loadChart() {
    return new Promise((resolve, reject) => {
      requireLoad([MOD_DIR + "libs/Chart.min.js"], resolve, reject);
    });
  }
  __name(loadChart, "loadChart");
  function loadCircleProgress() {
    const path = MOD_DIR + "libs/circle-progress.js";
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = path;
      script.onload = resolve;
      script.onerror = () => reject(new Error(path));
      document.head.appendChild(script);
    });
  }
  __name(loadCircleProgress, "loadCircleProgress");
  function appendSharedTemplates() {
    $("#notificationContentTemplate").find(".notificationOption3").hide();
    $("#resources").append(`
    <div id="tagGenWindowTemplate">
      <div class="featureWindowTitle windowTitle"></div>
      <div class="featureSelectionPanel featureSelectionPanelHiddenState">
        <div class="windowTitle smallerWindowTitle">${"Selected Features".localize()}</div>
        <div class="cost"></div>
        <div class="featureSelectionContainer featurePanel"></div>
      </div>
      <div class="featureStaffAsignPanel hidden">
        <div class="windowTitle smallerWindowTitle">${"Staff".localize()}</div>
        <div class="staffListContainer"></div>
      </div>
    </div>`);
  }
  __name(appendSharedTemplates, "appendSharedTemplates");
  async function initializeTag() {
    $("body").toggleClass("dark-mode", !!TechTycoon.getDataStore("TAGMod").settings["dark-mode"]);
    await tagMod.loadTranslations();
    appendSharedTemplates();
    await loadChart();
    await loadCircleProgress();
    installUtilities();
    installOverrides();
    installSettings();
    installResourceStyles();
    installGameLoop();
    installContextMenu();
    installModals();
    installHud();
    installNotifications();
    installNewGame();
    installGameDevelopment();
    installGameReviews();
    installGameHistory();
    installCreateEngine();
    installInfoStats();
    installStaff();
    installTraining();
    installMarketing();
    installConventions();
    installContracts();
    installResearchAndDevelopment();
    installHardware();
    installCoreDialogs();
    installMainMenu();
  }
  __name(initializeTag, "initializeTag");
  tagMod.loadTranslations = loadTranslations;
  tagMod.load = () => readyPromise ??= initializeTag();
  publishRuntime({ MOD_DIR, tagMod });
})();
