/**
 * ReleasePlanningDialog — hộp thoại cấu hình phát hành game (storefront,
 * region, timing). Mở từ màn hình "Game is ready!" sau khi XP animation hoàn tất.
 *
 * Phụ thuộc: UI, ReleasePlanning, GameManager, General, State, Sound.
 */
"use strict";
(function() {
  var releasePlanningConfirmed = !1;
  UI._showReleasePlanning = function(notification, onClosed) {
    UI.showReleasePlanningDialog({ notification: notification, onClosed: onClosed })
  };
  UI.showReleasePlanningDialog = function(options) {
    options || (options = {});
    var game = GameManager.company.currentGame;
    if (!game) return;
    ReleasePlanning.ensureReleasePlan(game);
    UI.showModalContent("#releasePlanningDialog", {
      close: !0,
      onOpen: function() { UI._buildReleasePlanningDialog($(".simplemodal-data"), game) },
      onClose: function() {
        UI._resetReleasePlanningDialog($("#releasePlanningDialog"));
        if (!releasePlanningConfirmed) {
          UI.showReleaseGameDialog({ skipAnimation: !0, disableCheckForNotifications: !0 })
        } else {
          options.notification && GameManager.removeFromActiveNotifications(options.notification);
          options.onClosed && options.onClosed()
        }
        releasePlanningConfirmed = !1
      },
      disableCheckForNotifications: !0
    })
  };

  UI._resetReleasePlanningDialog = function(dialog) {
    dialog.find(".storefrontsContainer").empty();
    dialog.find(".regionsContainer").empty();
    dialog.find(".scheduleWeekSelect").val("");
    dialog.find(".releasePlanningValidation").empty();
    dialog.find(".confirmReleasePlanningButton").removeClass("disabledButton").text("Release Now".localize());
    dialog.find(".releaseNowButton").addClass("selected");
    dialog.find(".scheduleButton").removeClass("selected");
    closeScheduleWeekPicker(dialog.find(".scheduleWeekField"));
    dialog.find(".scheduleWeekContainer").hide();
  };

  function closeScheduleWeekPicker(picker) {
    picker.find(".scheduleWeekTrigger").attr("aria-expanded", "false");
    picker.find(".scheduleWeekOptions").prop("hidden", true)
  }

  function bindScheduleWeekPicker(picker, weekSelect) {
    var trigger = picker.find(".scheduleWeekTrigger"),
      list = picker.find(".scheduleWeekOptions");

    function openPicker() {
      trigger.attr("aria-expanded", "true");
      list.prop("hidden", false).find('[aria-selected="true"]').focus()
    }

    trigger.off(".tagWeek").on("click.tagWeek", function() {
      Sound.click();
      list.prop("hidden") ? openPicker() : closeScheduleWeekPicker(picker)
    }).on("keydown.tagWeek", function(event) {
      if (event.which === 38 || event.which === 40) {
        event.preventDefault();
        openPicker()
      }
    });

    list.off(".tagWeek").on("click.tagWeek", ".scheduleWeekOption", function() {
      Sound.click();
      weekSelect.val($(this).val()).trigger("change");
      closeScheduleWeekPicker(picker);
      trigger.focus()
    }).on("keydown.tagWeek", ".scheduleWeekOption", function(event) {
      var options = list.children(), index = options.index(this), next;
      switch (event.which) {
        case 27: event.stopPropagation(); closeScheduleWeekPicker(picker); trigger.focus(); break;
        case 13:
        case 32: $(this).trigger("click"); break;
        case 36: next = 0; break;
        case 35: next = options.length - 1; break;
        case 37: next = index - 1; break;
        case 39: next = index + 1; break;
        case 38: next = index - 3; break;
        case 40: next = index + 3; break;
        default: return;
      }
      event.preventDefault();
      if (next !== void 0) options.eq(Math.max(0, Math.min(options.length - 1, next))).focus()
    });

    picker.off("focusout.tagWeek").on("focusout.tagWeek", function(event) {
      if (!event.relatedTarget || !$.contains(this, event.relatedTarget)) closeScheduleWeekPicker(picker)
    })
  }

  UI._buildReleasePlanningDialog = function(dialog, game) {
    var plan = game.releasePlan;
    var storefrontsContainer = dialog.find(".storefrontsContainer").empty();
    var platforms = game.platforms || [];
    for (var i = 0; i < platforms.length; i++) {
      var platform = platforms[i];
      var group = $("<div class='storefrontPlatformGroup'></div>");
      group.append($("<div class='storefrontPlatformName'></div>").text(platform.name));
      var options = $("<div class='storefrontOptions'></div>").appendTo(group);
      var storefronts = ReleasePlanning.getStorefrontsForPlatform(platform);
      for (var j = 0; j < storefronts.length; j++) {
        var storefront = storefronts[j];
        var checked = -1 !== plan.storefronts.indexOf(storefront.id) ? "checked='checked'" : "";
        var row = $("<label class='storefrontOption'></label>");
        row.append("<input type='checkbox' class='storefrontCheckbox' data-storefront-id='" + storefront.id + "' " + checked + " />");
        row.append($("<span></span>").text(storefront.name));
        options.append(row)
      }
      storefrontsContainer.append(group)
    }
    var regionsContainer = dialog.find(".regionsContainer").empty();
    for (var i = 0; i < ReleasePlanning.regions.length; i++) {
      var region = ReleasePlanning.regions[i];
      var checked = -1 !== plan.regions.indexOf(region.id) ? "checked='checked'" : "";
      var row = $("<label class='regionOption'></label>").toggleClass("releaseWorldwideOption", region.id === "worldwide");
      row.append("<input type='checkbox' class='regionCheckbox' data-region-id='" + region.id + "' " + checked + " />");
      row.append($("<span></span>").text(region.name.localize()));
      region.id === "worldwide" ? regionsContainer.prepend(row) : regionsContainer.append(row)
    }
    var scheduleWeekContainer = dialog.find(".scheduleWeekContainer");
    var scheduleWeekSelect = dialog.find(".scheduleWeekSelect");
    var weekPicker = scheduleWeekContainer.find(".scheduleWeekField");
    var weekOptions = weekPicker.find(".scheduleWeekOptions").empty();
    closeScheduleWeekPicker(weekPicker);
    scheduleWeekSelect.empty();
    for (var weekOffset = 1; weekOffset <= 24; weekOffset++) {
      var weekLabel = "{0} weeks".localize().format(weekOffset);
      scheduleWeekSelect.append($("<option></option>").val(weekOffset).text(weekLabel));
      weekOptions.append($('<button type="button" class="scheduleWeekOption btn-tm-action btn-tm-action-light" role="option" tabindex="-1"></button>')
        .val(weekOffset).text(weekLabel))
    }
    bindScheduleWeekPicker(weekPicker, scheduleWeekSelect);
    if (plan.releaseMode === "scheduled" && plan.scheduledWeek) {
      dialog.find(".releaseNowButton").removeClass("selected");
      dialog.find(".scheduleButton").addClass("selected");
      scheduleWeekContainer.show();
      scheduleWeekSelect.val(ReleasePlanning.getWeeksUntilRelease(GameManager.company, plan) || 1)
    } else {
      dialog.find(".releaseNowButton").addClass("selected");
      dialog.find(".scheduleButton").removeClass("selected");
      scheduleWeekSelect.val(plan.weeksUntilRelease || 4);
      scheduleWeekContainer.hide()
    }
    dialog.find(".storefrontCheckbox, .regionCheckbox").change(function() { UI._updateReleasePlanningDialog(dialog, game) });
    dialog.find(".releaseNowButton").unbind("click").click(function() { Sound.click();
      dialog.find(".releaseNowButton").addClass("selected");
      dialog.find(".scheduleButton").removeClass("selected");
      closeScheduleWeekPicker(weekPicker);
      scheduleWeekContainer.hide();
      UI._updateReleasePlanningDialog(dialog, game) });
    dialog.find(".scheduleButton").unbind("click").click(function() { Sound.click();
      dialog.find(".scheduleButton").addClass("selected");
      dialog.find(".releaseNowButton").removeClass("selected");
      scheduleWeekContainer.show();
      UI._updateReleasePlanningDialog(dialog, game) });
    scheduleWeekSelect.change(function() { UI._updateReleasePlanningDialog(dialog, game) });
    dialog.find(".cancelReleasePlanningButton").unbind("click").clickExclOnce(function() { Sound.click();
      UI.closeModal() });
    dialog.find(".confirmReleasePlanningButton").unbind("click").clickExclOnce(function() { Sound.click();
      UI._confirmReleasePlanning(dialog, game) });
    UI._updateReleasePlanningDialog(dialog, game)
  };

  UI._collectReleasePlanFromDialog = function(dialog, game) {
    var selectedStorefronts = [];
    dialog.find(".storefrontCheckbox:checked").each(function() { selectedStorefronts.push($(this).data("storefront-id")) });
    var selectedRegions = [];
    dialog.find(".regionCheckbox:checked").each(function() { selectedRegions.push($(this).data("region-id")) });
    var releaseMode = dialog.find(".releaseNowButton").hasClass("selected") ? "now" : "scheduled";
    var weeksUntilRelease = releaseMode === "scheduled" ? parseInt(dialog.find(".scheduleWeekSelect").val(), 10) : 0;
    var scheduledWeek = releaseMode === "scheduled" ? ReleasePlanning.calculateScheduledWeek(GameManager.company, weeksUntilRelease) : 0;
    return {
      storefronts: selectedStorefronts,
      regions: selectedRegions,
      releaseMode: releaseMode,
      scheduledWeek: scheduledWeek,
      weeksUntilRelease: weeksUntilRelease,
      configuredWeek: Math.floor(GameManager.company.currentWeek)
    }
  };

  UI._updateReleasePlanningDialog = function(dialog, game) {
    var plan = UI._collectReleasePlanFromDialog(dialog, game);
    var errors = ReleasePlanning.validateReleasePlan(game, plan);
    var storefrontReach = ReleasePlanning.calculateStorefrontReach(plan.storefronts);
    var regionReach = ReleasePlanning.calculateRegionReach(plan.regions);
    var timingFactor = ReleasePlanning.calculateTimingFactor(game, GameManager.company, plan.releaseMode, plan.scheduledWeek, plan.weeksUntilRelease);
    var reach = Math.roundToDecimals(storefrontReach * regionReach * timingFactor, 3);
    var cost = ReleasePlanning.calculateReleaseCost(game, plan);
    dialog.find(".reachValue").text(reach + "x");
    dialog.find(".costValue").text(UI.getShortNumberString(cost));
    var scheduleWeek = dialog.find(".scheduleWeekSelect"), selectedWeek = scheduleWeek.val();
    dialog.find(".scheduleWeekValue").text(scheduleWeek.find("option:selected").text());
    dialog.find(".scheduleWeekOption").each(function() {
      var selected = this.value === selectedWeek;
      $(this).toggleClass("selected", selected).attr("aria-selected", selected ? "true" : "false")
    });
    dialog.find(".storefrontOption, .regionOption").each(function() {
      var option = $(this);
      option.toggleClass("selected", option.find("input").prop("checked"))
    });
    dialog.find(".releaseModeButton").each(function() {
      var button = $(this);
      button.attr("aria-pressed", button.hasClass("selected") ? "true" : "false")
    });
    var validationEl = dialog.find(".releasePlanningValidation").empty();
    if (0 < errors.length) {
      for (var i = 0; i < errors.length; i++) validationEl.append("<div class='validationError'>" + errors[i] + "</div>");
      dialog.find(".confirmReleasePlanningButton").addClass("disabledButton")
    } else dialog.find(".confirmReleasePlanningButton").removeClass("disabledButton");
    var scheduled = plan.releaseMode === "scheduled";
    dialog.find(".confirmReleasePlanningButton").prop("disabled", 0 < errors.length)
      .toggleClass("tag-glyph-calendar", scheduled).toggleClass("tag-glyph-launch", !scheduled)
      .text(scheduled ? "Schedule Release".localize() : "Release Now".localize())
  };

  UI._confirmReleasePlanning = function(dialog, game) {
    if (dialog.find(".confirmReleasePlanningButton").hasClass("disabledButton")) return;
    var plan = UI._collectReleasePlanFromDialog(dialog, game);
    var errors = ReleasePlanning.validateReleasePlan(game, plan);
    if (0 < errors.length) return;
    var cost = ReleasePlanning.calculateReleaseCost(game, plan);
    0 < cost && GameManager.company.adjustCash(-cost, "Release setup".localize());
    game.releasePlan = plan;
    releasePlanningConfirmed = !0;
    UI.closeModal(function() {
      if (plan.releaseMode === "now") {
        game.flags.releasePlanningReady = !1;
        game.flags.releaseDialogStage = "";
        General.releaseGame(GameManager.company);
        GameManager.state = State.Idle;
        GameManager.autoSave()
      } else {
        game.flags.releaseDialogStage = "";
        General.scheduleRelease(GameManager.company, plan);
        GameManager.state = State.Idle;
        GameManager.autoSave()
      }
    })
  }
})();
