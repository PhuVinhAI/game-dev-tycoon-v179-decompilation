/**
 * Staff — tìm & thuê nhân viên: hộp thoại đặt ngân sách tìm kiếm (slider jQueryUI +
 * bộ lọc bài test), tick đếm tiến độ tìm ("Searching..."), sinh danh sách ứng viên
 * ngẫu nhiên theo seed (MersenneTwister — tái lập được khi load save), royalSlider
 * chọn ứng viên, thuê (tạo Character), xem danh sách nhân viên và đuổi việc.
 * Tên ứng viên: nổi tiếng lấy từ bảng nhại người thật chia theo nghiêng Tech/Design/
 * cân bằng × nam/nữ; thường = first name + last name ghép ngẫu nhiên.
 *
 * QUIRK GIỮ NGUYÊN:
 * - confirmStaffSearch: `selectedTests.first()` gọi xong VỨT kết quả (no-op).
 * - recalcSearchCost: `(tmpD /= 1)` chia 1 vô nghĩa; đa thức giữ nguyên dạng `0 + 1 * (…)`.
 * - buildStaffSlider: `card[0].id = void 0` — id thành "undefined" thay vì xoá attribute.
 * - _generateJobApplicants: talentRange +0.2 VĨNH VIỄN trong vòng for khi roll ≥ 0.95
 *   (mọi ứng viên SAU hưởng theo).
 * - _hireStaff: experience tính theo level LẺ (5 × qualityFactor) trong khi qualityF
 *   làm tròn xuống bậc 1/5.
 */

import { GameManager } from "../../../core/game-manager.js";
import { Notification } from "../../../domain/models/notification.js";
import { UI } from "../init.js";
import { WorkstationService } from "../../../domain/workstation/workstation-service.js";
import { Sound } from "../../../core/sound.js";
import { Character } from "../../../domain/models/character.js";
import { PlatformShim } from "../../../core/platform-shim.js";
import { DecisionNotifications } from "../../../domain/content/decisions/core.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  let selectedSlot,
    createFilterItem,
    selectedTests,
    searchCost,
    budgetPercent,
    recalcSearchCost,
    buildStaffSlider,
    famousMaleTechNames,
    famousMaleDesignNames,
    famousMaleAllRoundNames,
    famousFemaleTechNames,
    famousFemaleDesignNames,
    famousFemaleAllRoundNames,
    femaleFirstNames,
    maleFirstNames,
    lastNames;

  // OK của hộp thoại tìm người: trừ tiền, đẩy Notification {HireStaff} hẹn 1.5–3 tuần,
  // lưu findStaffData (tick listener bên dưới đếm tiến độ) rồi đóng modal;
  // thiếu tiền thì lắc nút OK.
  function confirmStaffSearch() {
    const company = GameManager.company;
    if (company.cash < searchCost) $(".okButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50);
    else {
      company.adjustCash(-searchCost, "Find Staff".localize("heading"));
      const ratio = budgetPercent / 100,
        durationWeeks = 1.5 + 1.5 * ratio;
      runtimeGlobals.Tutorial.hiringStaff(durationWeeks);
      company.notifications.push(new Notification("{HireStaff}", null, null, durationWeeks));
      GameManager.uiSettings.findStaffData = {
        costs: searchCost,
        ratio: ratio,
        tests: selectedTests.map((test) => {
          return test.id;
        }),
        slot: selectedSlot,
        startWeek: GameManager.company.currentWeek,
        targetWeek: GameManager.company.currentWeek + durationWeeks,
        seed: Math.floor(65535 * company.getRandom()),
      };
      // QUIRK: gọi first() xong vứt kết quả — no-op, giữ nguyên.
      selectedTests.first();
      UI.closeModal();
    }
  }
  // Ba bài test sàng lọc: minT/minD là phần điểm TỐI THIỂU dành cho Tech/Design
  // của ứng viên (trừ vào phần điểm tự do trong _generateJobApplicants).
  const applicantTests = [
    { id: "ComplexAlgorithms", name: "Complex Algorithms".localize(), minT: 0.6 },
    { id: "GameDemo", name: "Game Demo".localize(), minD: 0.3, minT: 0.3 },
    { id: "Showreel", name: "Showreel".localize(), minD: 0.6 },
  ];
  UI.isStaffSearchInProgress = function () {
    return GameManager.uiSettings ? null != GameManager.uiSettings.findStaffData : false;
  };
  let canvasContainer;
  // Tick: khi đang tìm người — đổi nút thuê thành nhãn "Searching..." (gỡ click)
  // và chạy thanh tiến độ theo tuần.
  // tmpA: (1) findStaffData → (2) tiến độ 0..1 ((tuần hiện tại − start) / (target − start)).
  GameManager.addTickListener(function () {
    let tmpA;

    if (UI.isStaffSearchInProgress() && GameManager.company) {
      ((tmpA = GameManager.uiSettings.findStaffData),
        (tmpA = (
          (GameManager.company.currentWeek - tmpA.startWeek) /
          (tmpA.targetWeek - tmpA.startWeek)
        ).clamp(0, 1)));
      canvasContainer || (canvasContainer = $("#canvasContainer"));
      const buttonBase = canvasContainer.find(".hireStaffButtonBase");
      buttonBase.hasClass("hireStaffButton") &&
        (buttonBase
          .unbind("click")
          .removeClass("hireStaffButton")
          .find(".hireButtonLabel")
          .text("Searching...".localize("button")),
        UI.maxFont("bold", buttonBase.find(".hireButtonLabel"), 12));
      buttonBase.find(".hireStaffProgress").css("width", 100 * tmpA + "%");
    }
  }, true);
  selectedSlot = 0;
  // Mở hộp thoại tìm người cho một slot bàn trống.
  // tmpC (tham số): (1) slot bàn → (2) container slider ngân sách → (3) container bộ lọc.
  // tmpL: (1) phần tử slider jQueryUI → (2) biến đếm vòng for bộ lọc.
  UI.showFindStaffWindow = function (tmpC) {
    if (!UI.isStaffSearchInProgress()) {
      selectedSlot = tmpC;
      tmpC = $(".hireStaffBudgetSlider");
      tmpC.empty();
      let tmpL = $('<div class="budgetSlider"></div>').slider({
        orientation: "horizontal",
        range: "min",
        min: 0,
        max: 100,
        value: 0,
        animate: "fast",
        slide: function (event, ui) {
          const sliderEl = $(ui.handle).closest(".budgetSlider");
          if (!sliderEl.hasClass("budgetSlider")) throw "couldn't find target slider";
          sliderEl.slider("value", ui.value);
          recalcSearchCost();
        },
      });
      tmpC.append(tmpL);
      searchCost = 0;
      selectedTests = [];
      tmpC = $(".findStaffFilters");
      tmpC.empty();
      for (tmpL = 0; tmpL < applicantTests.length; tmpL++)
        tmpC.append(createFilterItem(applicantTests[tmpL]));
      $("#findStaffDialog").find(".okButton").clickExcl(confirmStaffSearch);
      UI.showModalContent("#findStaffDialog", {
        close: true,
        onOpen: function () {
          recalcSearchCost();
        },
      });
    }
  };
  let selectedWorkstationSlot = 0,
    selectedWorkstationChassis = null,
    workstationChassisDialogMode = "purchase";
  UI.showBuyWorkstationWindow = function (slot) {
    if (!UI.isStaffSearchInProgress()) {
      selectedWorkstationSlot = slot;
      selectedWorkstationChassis = null;
      workstationChassisDialogMode = "purchase";
      const dialog = $("#buyWorkstationDialog"),
        container = dialog.find(".workstationPresetList"),
        chassisList = WorkstationService.getActiveChassis(GameManager.company);
      dialog.toggleClass("workstationCatalogCompact", chassisList.length <= 1);
      resetWorkstationChassisDialog("purchase");
      container.empty();
      for (let i = 0; i < chassisList.length; i++)
        container.append(createWorkstationChassisItem(chassisList[i]));
      chassisList.length || container.append(createNoWorkstationChassisMessage());
      chassisList.length && selectWorkstationChassis(chassisList[0]);
      dialog.find(".okButton").clickExcl(confirmWorkstationPurchase);
      UI.showModalContent("#buyWorkstationDialog", {
        close: true,
        onOpen: function () {
          updateWorkstationCostLabel();
        },
      });
    }
  };
  UI.showChangeWorkstationChassisWindow = function (slot) {
    selectedWorkstationSlot = slot;
    selectedWorkstationChassis = null;
    workstationChassisDialogMode = "change";
    const dialog = $("#buyWorkstationDialog"),
      container = dialog.find(".workstationPresetList"),
      chassisList = WorkstationService.getAvailableReplacementChassis(GameManager.company, slot);
    dialog.toggleClass("workstationCatalogCompact", chassisList.length <= 1);
    dialog.find(".windowTitle").text("Change Workstation Chassis".localize("workstation chassis"));
    dialog.find(".okButton").text("Change".localize("button"));
    container.empty();
    for (let i = 0; i < chassisList.length; i++)
      container.append(createWorkstationChassisItem(chassisList[i]));
    chassisList.length ||
      container.append(
        $('<div class="workstationEmptyMessage"></div>').text(
          "No Chassis upgrades available".localize("workstation chassis")
        )
      );
    chassisList.length && selectWorkstationChassis(chassisList[0]);
    dialog.find(".okButton").clickExcl(confirmWorkstationChassisChange);
    UI.showModalContent("#buyWorkstationDialog", {
      close: true,
      onOpen: function () {
        updateWorkstationCostLabel();
      },
      onClose: function () {
        resetWorkstationChassisDialog("purchase");
      },
    });
  };
  function resetWorkstationChassisDialog(mode) {
    const dialog = $("#buyWorkstationDialog");
    dialog.find(".windowTitle").text("Buy Workstation".localize());
    dialog.find(".okButton").text("Buy".localize("button"));
    workstationChassisDialogMode = mode || "purchase";
  }
  function confirmWorkstationPurchase() {
    if (!selectedWorkstationChassis) return;
    const result = WorkstationService.purchaseChassisForSlot(
      GameManager.company,
      selectedWorkstationSlot,
      selectedWorkstationChassis.id
    );
    if (!result.ok)
      $(".simplemodal-data").find(".okButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50);
    else {
      UI.closeModal();
      runtimeGlobals.VisualsManager.addComputer(selectedWorkstationSlot);
      runtimeGlobals.VisualsManager.refreshHiringButtons();
    }
  }
  function confirmWorkstationChassisChange() {
    if (!selectedWorkstationChassis) return;
    const result = WorkstationService.changeChassis(
      GameManager.company,
      selectedWorkstationSlot,
      selectedWorkstationChassis.id
    );
    if (!result.ok)
      $(".simplemodal-data").find(".okButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50);
    else
      UI.closeModal(function () {
        UI.showWorkstationWindow(selectedWorkstationSlot);
      });
  }
  function createWorkstationChassisItem(chassis) {
    const preset = WorkstationService.getDefaultPresetForChassis(chassis.id),
      presetParts = getPresetPartSummary(preset);
    const item = $('<div class="selectableGameFeatureItem workstationPresetItem"></div>'),
      name = $('<div class="workstationPresetName"></div>').text(chassis.name.localize()),
      description = $('<div class="workstationPresetDescription"></div>').text(
        (chassis.description || "").localize()
      ),
      status = $('<div class="workstationPresetStatus"></div>').text(
        WorkstationService.getAvailabilityLabel(GameManager.company, chassis, false)
      ),
      slotSummary = $('<div class="workstationPresetDescription"></div>').text(
        "Slots: CPU {0}, RAM {1}, GPU {2}, Storage {3} | Max tier {4}"
          .localize("workstation chassis")
          .format(
            chassis.slots.cpu,
            chassis.slots.ram,
            chassis.slots.gpu,
            chassis.slots.storage,
            chassis.tierMax
          )
      ),
      presetSummary = $('<div class="workstationPresetDescription"></div>').text(
        "Includes: {0}".localize("workstation chassis").format(presetParts)
      ),
      result =
        "change" === workstationChassisDialogMode
          ? WorkstationService.canChangeChassis(
              GameManager.company,
              selectedWorkstationSlot,
              chassis.id
            )
          : null,
      cost = $('<div class="workstationPresetCost"></div>').text(
        result
          ? getUpgradeCostText(result.newCost, result.resaleValue, result.netCost)
          : UI.getShortNumberString(chassis.cost)
      );
    item.addClass("workstationStatusActive");
    item.append(name);
    item.append(status);
    item.append(description);
    item.append(slotSummary);
    item.append(presetSummary);
    item.append(cost);
    item.clickExcl(function () {
      selectWorkstationChassis(chassis);
    });
    item.data("chassisId", chassis.id);
    return item;
  }
  function createNoWorkstationChassisMessage() {
    const item = $('<div class="workstationEmptyMessage"></div>');
    item.text(
      "No Workstation Chassis is available in the current year.".localize("workstation chassis locked")
    );
    return item;
  }
  function selectWorkstationChassis(chassis) {
    selectedWorkstationChassis = chassis;
    const dialog = $("#buyWorkstationDialog");
    dialog.find(".workstationPresetItem").removeClass("selectedFeature");
    dialog.find(".workstationPresetItem").each(function () {
      $(this).data("chassisId") === chassis.id && $(this).addClass("selectedFeature");
    });
    updateWorkstationCostLabel();
  }
  function updateWorkstationCostLabel() {
    if (selectedWorkstationChassis) {
      const modal = $(".simplemodal-data"),
        costLabel = modal.find(".windowCostLabel"),
        result =
          "change" === workstationChassisDialogMode
            ? WorkstationService.canChangeChassis(
                GameManager.company,
                selectedWorkstationSlot,
                selectedWorkstationChassis.id
              )
            : WorkstationService.canPurchaseChassisForSlot(
                GameManager.company,
                selectedWorkstationSlot,
                selectedWorkstationChassis.id
              );
      UI.maxFont(
        undefined,
        costLabel,
        20,
        "change" === workstationChassisDialogMode
          ? getUpgradeCostText(result.newCost, result.resaleValue, result.netCost)
          : "Cost: {0}".localize().format(UI.getShortNumberString(selectedWorkstationChassis.cost))
      );
      modal.find(".okButton").toggleClass("disabledButton", !result.ok);
      costLabel.toggleClass("red", !result.ok && "not-enough-cash" === result.reason);
    } else {
      const emptyDialog = $(".simplemodal-data"),
        emptyCostLabel = emptyDialog.find(".windowCostLabel");
      UI.maxFont(
        undefined,
        emptyCostLabel,
        18,
        "No Chassis available".localize("workstation chassis locked")
      );
      emptyDialog.find(".okButton").addClass("disabledButton");
      emptyCostLabel.addClass("red");
    }
  }
  let selectedWorkstationDetailSlot = 0,
    selectedWorkstationUpgrade = null,
    selectedWorkstationPartCategory = "cpu",
    selectedWorkstationPartIndex = 0,
    selectedWorkstationVendor = "all";
  UI.showWorkstationWindow = function (slot) {
    selectedWorkstationDetailSlot = slot;
    selectedWorkstationUpgrade = null;
    selectedWorkstationPartCategory = "cpu";
    selectedWorkstationPartIndex = 0;
    selectedWorkstationVendor = "all";
    const dialog = $("#workstationDialog");
    renderWorkstationDetail(dialog);
    ensureWorkstationActionButtons(dialog);
    dialog.find(".okButton").clickExcl(confirmWorkstationUpgrade);
    dialog.find(".workstationQuickUpgradeButton").clickExcl(showWorkstationQuickUpgradeConfirmation);
    dialog.find(".workstationChangeChassisButton").clickExcl(function () {
      const slot = selectedWorkstationDetailSlot;
      UI.closeModal(function () {
        UI.showChangeWorkstationChassisWindow(slot);
      });
    });
    UI.showModalContent("#workstationDialog", {
      close: true,
      onOpen: function () {
        updateWorkstationDetailCostLabel();
      },
    });
  };
  function confirmWorkstationUpgrade() {
    if (!selectedWorkstationUpgrade) return;
    const result =
      "all" === selectedWorkstationUpgrade.partIndex
        ? WorkstationService.upgradeAllParts(
            GameManager.company,
            selectedWorkstationDetailSlot,
            selectedWorkstationUpgrade.category,
            selectedWorkstationUpgrade.partId
          )
        : WorkstationService.upgradePart(
            GameManager.company,
            selectedWorkstationDetailSlot,
            selectedWorkstationUpgrade.category,
            selectedWorkstationUpgrade.partId,
            selectedWorkstationUpgrade.partIndex
          );
    if (!result.ok) {
      $(".simplemodal-data").find(".okButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50);
      updateWorkstationDetailCostLabel();
    } else {
      selectedWorkstationUpgrade = null;
      renderWorkstationDetail($(".simplemodal-data"));
      updateWorkstationDetailCostLabel("Upgraded".localize());
    }
  }
  function ensureWorkstationActionButtons(dialog) {
    const wrapper = dialog.find(".okButtonWrapper");
    wrapper.find(".workstationQuickUpgradeButton").length ||
      wrapper.append(
        $(
          '<div class="workstationQuickUpgradeButton tag-glyph-action tag-glyph-bolt selectorButton windowMainActionButton orangeButton workstationActionButton" title="ll:{Quick Upgrade}"></div>'
        )
      );
    wrapper.find(".workstationChangeChassisButton").length ||
      wrapper.append(
        $(
          '<div class="workstationChangeChassisButton tag-glyph-action tag-glyph-chassis selectorButton windowMainActionButton orangeButton workstationActionButton" title="ll:{Change Chassis}"></div>'
        )
      );
    updateWorkstationActionButtonLabels(dialog);
  }
  function updateWorkstationActionButtonLabels(dialog) {
    dialog.find(".workstationQuickUpgradeButton").text("Quick Upgrade".localize("button"));
    dialog.find(".workstationChangeChassisButton").text("Change Chassis".localize("button"));
  }
  function showWorkstationQuickUpgradeConfirmation() {
    const result = WorkstationService.canQuickUpgradeParts(
      GameManager.company,
      selectedWorkstationDetailSlot
    );
    if (!result.operations.length) {
      updateWorkstationDetailCostLabel(
        "No quick upgrades available".localize("workstation quick upgrade")
      );
      $(".simplemodal-data").find(".okButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50);
      return;
    }
    const dialog = $("#workstationQuickUpgradeDialog"),
      costText = getUpgradeCostText(result.newCost, result.resaleValue, result.netCost);
    dialog
      .find(".workstationQuickUpgradeMessage")
      .text(
        "Quick upgrade will replace {0} part slot(s) with the newest available parts for this chassis."
          .localize("workstation quick upgrade")
          .format(result.operations.length)
      );
    dialog
      .find(".workstationQuickUpgradeCost")
      .text(costText)
      .toggleClass("red", !result.ok && "not-enough-cash" === result.reason);
    dialog.find(".confirmActionButton").toggleClass("disabledButton", !result.ok);
    dialog.find(".confirmActionButton").clickExclOnce(function () {
      Sound.click();
      confirmWorkstationQuickUpgrade(dialog);
    });
    dialog.find(".cancelActionButton").clickExclOnce(function () {
      Sound.click();
      dialog.dialog("close");
    });
    dialog.gdDialog({ close: true, popout: true, zIndex: 8e3 });
  }
  function confirmWorkstationQuickUpgrade(dialog) {
    const result = WorkstationService.quickUpgradeParts(
      GameManager.company,
      selectedWorkstationDetailSlot
    );
    if (!result.ok) {
      dialog.find(".centeredButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50);
      dialog
        .find(".workstationQuickUpgradeCost")
        .text(getUpgradeCostText(result.newCost, result.resaleValue, result.netCost))
        .toggleClass("red", "not-enough-cash" === result.reason);
      return;
    }
    dialog.dialog("close");
    selectedWorkstationUpgrade = null;
    renderWorkstationDetail($(".simplemodal-data"));
    updateWorkstationDetailCostLabel(
      "Upgraded {0} part(s)".localize("workstation quick upgrade").format(result.operations.length)
    );
  }
  function renderWorkstationDetail(dialog) {
    const workstation = WorkstationService.getWorkstation(
        GameManager.company,
        selectedWorkstationDetailSlot
      ),
      container = dialog.find(".workstationPartList"),
      maintenanceLabel = dialog.find(".workstationMaintenanceLabel");
    container.empty();
    dialog
      .find(".workstationSlotLabel")
      .text("Slot {0}".localize().format(selectedWorkstationDetailSlot));
    updateWorkstationActionButtonLabels(dialog);
    if (!workstation) {
      maintenanceLabel.text("");
      container.append(
        $('<div class="workstationEmptyMessage"></div>').text("No Workstation installed.".localize())
      );
      return;
    }
    const chassis = WorkstationService.getChassis(workstation.chassisId);
    maintenanceLabel.text(
      "{0} | slots CPU {1}, RAM {2}, GPU {3}, Storage {4} | max tier {5} | {6} per month"
        .localize("workstation detail")
        .format(
          chassis.name.localize(),
          chassis.slots.cpu,
          chassis.slots.ram,
          chassis.slots.gpu,
          chassis.slots.storage,
          chassis.tierMax,
          UI.getShortNumberString(
            WorkstationService.getMonthlyMaintenanceForSlot(
              GameManager.company,
              selectedWorkstationDetailSlot
            )
          )
        )
    );
    normalizeSelectedWorkstationPartSlot(workstation);
    const categories = WorkstationService.getPartCategories();
    const grid = $('<div class="workstationInstalledGrid"></div>');
    for (let i = 0; i < categories.length; i++)
      grid.append(createWorkstationPartCategory(workstation, categories[i]));
    container.append(
      $('<div class="workstationInventory"></div>')
        .append(
          $('<div class="workstationInventoryTitle"></div>').text(
            "Installed Parts".localize("workstation detail")
          )
        )
        .append(grid)
    );
    container.append(createWorkstationUpgradePanel(workstation));
  }
  function createWorkstationPartCategory(workstation, category) {
    const chassis = WorkstationService.getChassis(workstation.chassisId),
      count = chassis.slots[category] || 1,
      item = $('<div class="workstationPartCategory"></div>').addClass(
        "workstationPartCategory-" + category
      ),
      header = $('<div class="workstationPartHeader"></div>'),
      icon = $('<img class="workstationPartIcon" />'),
      title = $('<div class="workstationPartTitle"></div>');
    icon.attr("src", WorkstationService.getCategoryIcon(category));
    title.text("{0} ({1})".format(WorkstationService.getCategoryLabel(category), count));
    header.append(icon);
    header.append(title);
    item.append(header);
    for (let i = 0; i < count; i++) item.append(createWorkstationPartSlot(workstation, category, i));
    return item;
  }
  function createWorkstationPartSlot(workstation, category, partIndex) {
    const partIds = getUiPartList(workstation.parts[category]),
      partId = partIds[partIndex],
      currentPart = partId ? WorkstationService.getPart(partId, category) : null,
      status = currentPart
        ? WorkstationService.getAvailabilityStatus(GameManager.company, currentPart)
        : "empty",
      slot = $('<div class="workstationPartSlot"></div>'),
      current = $('<div class="workstationCurrentPart"></div>'),
      state = $('<div class="workstationPartStatus"></div>');
    slot.addClass(
      "workstationStatus" +
        ("discontinued" === status ? "Discontinued" : "empty" === status ? "Empty" : "Active")
    );
    selectedWorkstationPartCategory === category &&
      selectedWorkstationPartIndex === partIndex &&
      slot.addClass("selectedFeature");
    current.text(
      "{0} #{1}: {2}".format(
        WorkstationService.getCategoryLabel(category),
        partIndex + 1,
        currentPart ? currentPart.name.localize() : "Empty".localize("workstation part slot")
      )
    );
    state.text(
      currentPart
        ? WorkstationService.getAvailabilityLabel(GameManager.company, currentPart, true)
        : "Empty slot".localize("workstation part slot")
    );
    slot.append(current);
    slot.append(state);
    slot.clickExcl(function () {
      selectedWorkstationPartCategory = category;
      selectedWorkstationPartIndex = partIndex;
      selectedWorkstationVendor = "all";
      selectedWorkstationUpgrade = null;
      renderWorkstationDetail($(".simplemodal-data"));
      updateWorkstationDetailCostLabel();
    });
    return slot;
  }
  function createWorkstationUpgradePanel(workstation) {
    const panel = $('<div class="workstationUpgradePanel"></div>'),
      header = $('<div class="workstationUpgradePanelHeader"></div>').text(
        "Upgrade Parts".localize("workstation upgrade")
      ),
      categoryTabs = $('<div class="workstationCategoryTabs"></div>'),
      slotTabs = $('<div class="workstationSlotTabs"></div>'),
      vendorTabs = $('<div class="workstationVendorTabs"></div>'),
      list = $('<div class="workstationUpgradeList"></div>');
    panel.append(header);
    panel.append(categoryTabs);
    panel.append(createWorkstationFilter("Slot".localize("workstation filter"), slotTabs));
    panel.append(createWorkstationFilter("Vendor".localize("workstation filter"), vendorTabs));
    panel.append(list);
    appendWorkstationCategoryTabs(categoryTabs, workstation);
    appendWorkstationSlotTabs(slotTabs, workstation);
    appendWorkstationVendorTabs(vendorTabs);
    appendWorkstationUpgradeList(list, workstation);
    return panel;
  }
  function createWorkstationFilter(label, options) {
    return $('<div class="workstationFilterGroup"></div>')
      .append($('<div class="workstationFilterLabel"></div>').text(label))
      .append(options);
  }
  function appendWorkstationCategoryTabs(container, workstation) {
    const categories = WorkstationService.getPartCategories();
    for (let i = 0; i < categories.length; i++) {
      let category = categories[i],
        tab = $('<div class="workstationCategoryTab"></div>')
          .addClass("workstationCategoryTab-" + category)
          .text(WorkstationService.getCategoryLabel(category));
      tab.append(
        $('<img class="workstationCategoryGlyph" alt="" />').attr(
          "src",
          WorkstationService.getCategoryIcon(category)
        )
      );
      selectedWorkstationPartCategory === category && tab.addClass("selectedFeature");
      tab.clickExcl(createWorkstationCategoryTabClick(workstation, category));
      container.append(tab);
    }
  }
  function createWorkstationCategoryTabClick(workstation, category) {
    return function () {
      selectedWorkstationPartCategory = category;
      selectedWorkstationPartIndex = 0;
      selectedWorkstationVendor = "all";
      selectedWorkstationUpgrade = null;
      renderWorkstationDetail($(".simplemodal-data"));
      updateWorkstationDetailCostLabel();
    };
  }
  function appendWorkstationSlotTabs(container, workstation) {
    const chassis = WorkstationService.getChassis(workstation.chassisId),
      count = chassis.slots[selectedWorkstationPartCategory] || 1;
    if (1 < count) {
      const allTab = $('<div class="workstationSlotTab workstationSlotAllTab"></div>').text(
        "All".localize("workstation slot tab")
      );
      "all" === selectedWorkstationPartIndex && allTab.addClass("selectedFeature");
      allTab.clickExcl(function () {
        selectedWorkstationPartIndex = "all";
        selectedWorkstationVendor = "all";
        selectedWorkstationUpgrade = null;
        renderWorkstationDetail($(".simplemodal-data"));
        updateWorkstationDetailCostLabel();
      });
      container.append(allTab);
    }
    for (let i = 0; i < count; i++) {
      let tab = $('<div class="workstationSlotTab"></div>').text("#{0}".format(i + 1));
      i === selectedWorkstationPartIndex && tab.addClass("selectedFeature");
      tab.clickExcl(createWorkstationSlotTabClick(i));
      container.append(tab);
    }
  }
  function createWorkstationSlotTabClick(partIndex) {
    return function () {
      selectedWorkstationPartIndex = partIndex;
      selectedWorkstationVendor = "all";
      selectedWorkstationUpgrade = null;
      renderWorkstationDetail($(".simplemodal-data"));
      updateWorkstationDetailCostLabel();
    };
  }
  function appendWorkstationVendorTabs(container) {
    const vendors = getAvailableUpgradeVendors(
        selectedWorkstationPartCategory,
        selectedWorkstationPartIndex
      ),
      allTab = $('<div class="workstationVendorTab"></div>').text("All".localize("workstation vendor"));
    if ("all" !== selectedWorkstationVendor && -1 === vendors.indexOf(selectedWorkstationVendor))
      selectedWorkstationVendor = "all";
    "all" === selectedWorkstationVendor && allTab.addClass("selectedFeature");
    allTab.clickExcl(function () {
      selectedWorkstationVendor = "all";
      selectedWorkstationUpgrade = null;
      renderWorkstationDetail($(".simplemodal-data"));
      updateWorkstationDetailCostLabel();
    });
    container.append(allTab);
    for (let i = 0; i < vendors.length; i++) {
      let vendor = vendors[i],
        tab = $('<div class="workstationVendorTab"></div>').text(vendor);
      selectedWorkstationVendor === vendor && tab.addClass("selectedFeature");
      tab.clickExcl(createWorkstationVendorTabClick(vendor));
      container.append(tab);
    }
  }
  function createWorkstationVendorTabClick(vendor) {
    return function () {
      selectedWorkstationVendor = vendor;
      selectedWorkstationUpgrade = null;
      renderWorkstationDetail($(".simplemodal-data"));
      updateWorkstationDetailCostLabel();
    };
  }
  function appendWorkstationUpgradeList(container, workstation) {
    let partIds = getUiPartList(workstation.parts[selectedWorkstationPartCategory]),
      currentPartId =
        "all" === selectedWorkstationPartIndex ? null : partIds[selectedWorkstationPartIndex],
      currentPart = currentPartId
        ? WorkstationService.getPart(currentPartId, selectedWorkstationPartCategory)
        : null,
      parts =
        "all" === selectedWorkstationPartIndex
          ? getAvailableAllSlotUpgradeParts(selectedWorkstationPartCategory)
          : WorkstationService.getAvailableUpgradeParts(
              GameManager.company,
              selectedWorkstationDetailSlot,
              selectedWorkstationPartCategory,
              selectedWorkstationPartIndex
            );
    "all" !== selectedWorkstationVendor &&
      (parts = parts.filter((part) => {
        return part.vendor === selectedWorkstationVendor;
      }));
    if (!parts.length) {
      container.append(
        $('<div class="workstationNoUpgrade"></div>').text("No upgrades available".localize())
      );
      return;
    }
    for (let i = 0; i < parts.length; i++)
      container.append(
        createWorkstationUpgradeItem(
          selectedWorkstationPartCategory,
          selectedWorkstationPartIndex,
          currentPart,
          parts[i]
        )
      );
  }
  function getAvailableAllSlotUpgradeParts(category) {
    const workstation = WorkstationService.getWorkstation(
        GameManager.company,
        selectedWorkstationDetailSlot
      ),
      chassis = workstation ? WorkstationService.getChassis(workstation.chassisId) : null,
      parts = WorkstationService.getAvailableParts(GameManager.company, category),
      result = [];
    for (let i = 0; i < parts.length; i++) {
      let part = parts[i],
        preview = WorkstationService.canUpgradeAllParts(
          GameManager.company,
          selectedWorkstationDetailSlot,
          category,
          part.id
        );
      chassis && part.tier <= chassis.tierMax && preview.operations.length && result.push(part);
    }
    return result.sort((left, right) => {
      if ((left.tier || 0) !== (right.tier || 0)) return (left.tier || 0) - (right.tier || 0);
      if ((left.cost || 0) !== (right.cost || 0)) return (left.cost || 0) - (right.cost || 0);
      return left.name < right.name ? -1 : left.name > right.name ? 1 : 0;
    });
  }
  function getAvailableUpgradeVendors(category, partIndex) {
    const parts =
        "all" === partIndex
          ? getAvailableAllSlotUpgradeParts(category)
          : WorkstationService.getAvailableUpgradeParts(
              GameManager.company,
              selectedWorkstationDetailSlot,
              category,
              partIndex
            ),
      vendors = [];
    for (let i = 0; i < parts.length; i++) {
      let vendor = parts[i].vendor;
      vendor && -1 === vendors.indexOf(vendor) && vendors.push(vendor);
    }
    return vendors.sort();
  }
  function createWorkstationUpgradeItem(category, partIndex, currentPart, part) {
    const workstation = WorkstationService.getWorkstation(
        GameManager.company,
        selectedWorkstationDetailSlot
      ),
      preview =
        "all" === partIndex
          ? WorkstationService.canUpgradeAllParts(
              GameManager.company,
              selectedWorkstationDetailSlot,
              category,
              part.id
            )
          : null,
      resaleValue = preview
        ? preview.resaleValue
        : WorkstationService.getInstalledPartResaleValue(workstation, category, partIndex),
      netCost = preview ? preview.netCost : Math.max(0, (part.cost || 0) - resaleValue),
      newCost = preview ? preview.newCost : part.cost || 0,
      item = $('<div class="selectableGameFeatureItem workstationUpgradeItem"></div>'),
      name = $('<div class="workstationUpgradeName"></div>').text(part.name.localize()),
      meta = $('<div class="workstationUpgradeMeta"></div>').text(
        "Tier {0} · {1}".localize("workstation part meta").format(part.tier, part.vendor)
      ),
      cost = $('<div class="workstationUpgradeCost"></div>').text(
        "Price {0}".localize("workstation part cost").format(UI.getShortNumberString(newCost))
      ),
      resale = $('<div class="workstationUpgradeResale"></div>').text(
        resaleValue
          ? "Trade-in {0}"
              .localize("workstation part cost")
              .format(UI.getShortNumberString(resaleValue))
          : "No resale".localize("workstation part cost")
      ),
      net = $('<div class="workstationUpgradeNet"></div>').text(
        "Pay {0}".localize("workstation part cost").format(UI.getShortNumberString(netCost))
      );
    item.append(name);
    item.append(meta);
    item.append(cost);
    item.append(resale);
    item.append(net);
    item.data("category", category);
    item.data("partIndex", partIndex);
    item.data("partId", part.id);
    selectedWorkstationUpgrade &&
      selectedWorkstationUpgrade.category === category &&
      selectedWorkstationUpgrade.partIndex === partIndex &&
      selectedWorkstationUpgrade.partId === part.id &&
      item.addClass("selectedFeature");
    item.clickExcl(function () {
      selectedWorkstationUpgrade = { category: category, partIndex: partIndex, partId: part.id };
      const dialog = $(".simplemodal-data");
      dialog.find(".workstationUpgradeItem").removeClass("selectedFeature");
      item.addClass("selectedFeature");
      updateWorkstationDetailCostLabel();
    });
    return item;
  }
  function normalizeSelectedWorkstationPartSlot(workstation) {
    const categories = WorkstationService.getPartCategories();
    -1 === categories.indexOf(selectedWorkstationPartCategory) &&
      (selectedWorkstationPartCategory = categories[0]);
    const chassis = WorkstationService.getChassis(workstation.chassisId),
      count = chassis.slots[selectedWorkstationPartCategory] || 1;
    if ("all" === selectedWorkstationPartIndex) {
      1 >= count && (selectedWorkstationPartIndex = 0);
      return;
    }
    selectedWorkstationPartIndex = parseInt(selectedWorkstationPartIndex, 10);
    (isNaN(selectedWorkstationPartIndex) || selectedWorkstationPartIndex < 0) &&
      (selectedWorkstationPartIndex = 0);
    selectedWorkstationPartIndex >= count && (selectedWorkstationPartIndex = count - 1);
  }
  function updateWorkstationDetailCostLabel(statusText) {
    updateWorkstationUpgradeCostLabel(statusText);
  }
  function updateWorkstationUpgradeCostLabel(statusText) {
    const modal = $(".simplemodal-data"),
      costLabel = modal.find(".windowCostLabel"),
      upgradeButton = modal.find(".okButton");
    upgradeButton.toggleClass("disabledButton", !selectedWorkstationUpgrade);
    if (statusText) {
      UI.maxFont(undefined, costLabel, 18, statusText);
      costLabel.removeClass("red");
      return;
    }
    if (!selectedWorkstationUpgrade) {
      UI.maxFont(undefined, costLabel, 18, "Select an upgrade".localize());
      costLabel.removeClass("red");
      return;
    }
    const result =
      "all" === selectedWorkstationUpgrade.partIndex
        ? WorkstationService.canUpgradeAllParts(
            GameManager.company,
            selectedWorkstationDetailSlot,
            selectedWorkstationUpgrade.category,
            selectedWorkstationUpgrade.partId
          )
        : WorkstationService.canUpgradePart(
            GameManager.company,
            selectedWorkstationDetailSlot,
            selectedWorkstationUpgrade.category,
            selectedWorkstationUpgrade.partId,
            selectedWorkstationUpgrade.partIndex
          );
    upgradeButton.toggleClass("disabledButton", !result.ok);
    UI.maxFont(
      undefined,
      costLabel,
      18,
      getUpgradeCostText(result.newCost, result.resaleValue, result.netCost)
    );
    costLabel.toggleClass("red", !result.ok && "not-enough-cash" === result.reason);
  }
  function getUpgradeCostText(newCost, resaleValue, netCost) {
    return resaleValue
      ? "New: {0} | Resale: {1} | Net: {2}"
          .localize()
          .format(
            UI.getShortNumberString(newCost),
            UI.getShortNumberString(resaleValue),
            UI.getShortNumberString(netCost)
          )
      : "New: {0} | No resale | Net: {1}"
          .localize("workstation part cost")
          .format(UI.getShortNumberString(newCost), UI.getShortNumberString(netCost));
  }
  function getPresetPartSummary(preset) {
    if (!preset || !preset.parts) return "";
    const categories = WorkstationService.getPartCategories(),
      names = [];
    for (let i = 0; i < categories.length; i++) {
      let category = categories[i],
        partIds = getUiPartList(preset.parts[category]);
      for (let j = 0; j < partIds.length; j++) {
        let part = WorkstationService.getPart(partIds[j], category);
        part && names.push(part.name.localize());
      }
    }
    return names.join(", ");
  }
  function getUiPartList(value) {
    if (!value) return [];
    if ("[object Array]" === Object.prototype.toString.call(value)) return value.slice();
    return [value];
  }
  // Một ô bộ lọc bài test — chỉ chọn được tối đa MỘT (bấm lại = bỏ chọn).
  ((createFilterItem = function (test) {
    const item = $('<div class="selectableGameFeatureItem"></div>').text(test.name);
    item.clickExcl(function () {
      item.hasClass("selectedFeature")
        ? (item.removeClass("selectedFeature"), (selectedTests = []))
        : (item.parent().find(".selectableGameFeatureItem").removeClass("selectedFeature"),
          (selectedTests = []),
          item.addClass("selectedFeature"),
          selectedTests.push(test));
    });
    return item;
  }),
    (selectedTests = []),
    (searchCost = 0),
    (budgetPercent = 0),
    // Tính chi phí từ slider: đa thức trên t = value/100 cho thang 2..200, ×1E4 thành
    // tiền (20k..2M) — cập nhật nhãn Cost (đỏ nếu vượt tiền đang có).
    // tmpA: (1) vùng .simplemodal-data → (2) nhãn .windowCostLabel.
    // tmpC: (1) t² → (2) chi phí.  tmpD: (1) t → (2) t³.
    (recalcSearchCost = function () {
      let tmpA = $(".simplemodal-data"),
        sliderValue = tmpA.find(".budgetSlider").slider("value"),
        tmpC,
        tmpD = sliderValue / 100;
      tmpC = (tmpD /= 1) * tmpD;
      tmpD *= tmpC;
      tmpC = Math.floor(
        2 + 198 * (0 + 1 * (-0.5 * tmpD * tmpC + 3 * tmpC * tmpC + -3.5 * tmpD + 2 * tmpC))
      );
      searchCost = tmpC *= 1e4;
      budgetPercent = sliderValue;
      tmpA = tmpA.find(".windowCostLabel");
      UI.maxFont(
        undefined,
        tmpA,
        20,
        "Cost: {0}".localize().format(UI.getShortNumberString(searchCost))
      );
      tmpA.toggleClass("red", searchCost > GameManager.company.cash);
    }));
  // Sinh 2–5 ứng viên từ findStaffData (thiếu thì mặc định ratio 0.1, không test — khi
  // mod/console gọi thẳng). Chất lượng ăn theo talentRange (0.4; công ty level 4: 0.8;
  // mỗi roll ≥ 0.95 cộng 0.2 vĩnh viễn). Ứng viên KHÔNG nổi tiếng có thể bị loại
  // (re-roll, i--) khi rng ≤ ratio+0.1 (trần 0.7), tối đa 2 lần liên tiếp.
  // Registers (minifier tái sử dụng — phase đánh dấu inline):
  // tmpI: (1) roll chất lượng 0..1 → (2) giới tính "male"/"female".
  // tmpO: (1) level 1..5 → (2) lương (±20%, làm tròn xuống nghìn).
  // tmpM: (1) phần điểm tự do (1 − minT − minD) → (2) điểm Design.
  // tmpR: (1) minD của bài test → (2) researchFactor.
  // tmpS: (1) tổng điểm (200 × level) → (2) điểm Tech (tổng − Design).
  // tmpQ: (1) roll research → (2) cờ "ứng viên nổi tiếng" (cả 3 roll > 0.5).
  // tmpP: (1) roll speed → (2) reset !1 → (3) xác suất nữ (0.25; sponsoredWomenInTech 0.5)
  //       → (4) isFamous theo nhánh chọn tên.
  UI._generateJobApplicants = function () {
    let ratio,
      selectedTest,
      company,
      rng,
      applicants,
      applicantCount,
      discardStreak,
      talentRange,
      usedNames,
      i,
      tmpI,
      qualityFactor,
      tmpO,
      tmpM,
      tmpR,
      tmpS,
      tmpQ,
      tmpP,
      speedFactor,
      pickedName;

    let searchData = GameManager.uiSettings.findStaffData;
    searchData || (searchData = { ratio: 0.1, tests: [] });
    searchData.seed || (searchData.seed = Math.floor(65535 * GameManager.company.getRandom()));
    for (
      ratio = searchData.ratio,
        selectedTest = applicantTests.first(function (test) {
          return test.id == searchData.tests.first();
        }),
        company = GameManager.company,
        rng = new MersenneTwister(searchData.seed),
        applicants = [],
        applicantCount = Math.floor(2 + 3 * (ratio + 0.2).clamp(0, 1)),
        discardStreak = 0,
        talentRange = 4 == company.currentLevel ? 0.8 : 0.4,
        usedNames = GameManager.company.staff.map((member) => {
          return member.name;
        }),
        i = 0;
      i < applicantCount;
      i++
    ) {
      tmpI = ratio / 3 + (1 - ratio / 3) * rng.random();
      0.95 <= rng.random() && (talentRange += 0.2);
      ((qualityFactor = 0.2 + talentRange * tmpI),
        (tmpO = Math.floor(5 * qualityFactor).clamp(1, 5)),
        (tmpM = 1),
        (tmpR = 0));
      selectedTest &&
        (selectedTest.minT && (tmpM -= selectedTest.minT),
        selectedTest.minD && ((tmpR = selectedTest.minD), (tmpM -= tmpR)));
      ((tmpS = 200 * tmpO),
        (tmpM = tmpS * tmpR + tmpS * tmpM * rng.random()),
        (tmpS = tmpS - tmpM),
        (tmpQ = rng.random()),
        (tmpR = 0.2 + talentRange * tmpQ),
        (tmpP = rng.random()),
        (speedFactor = 0.2 + talentRange * tmpP),
        (tmpQ = 0.5 < tmpP && 0.5 < tmpI && 0.5 < tmpQ));
      if (!tmpQ && 2 > discardStreak && rng.random() <= (ratio + 0.1).clamp(0, 0.7))
        (i--, discardStreak++);
      else {
        // discardStreak reset khi nhận ứng viên; tmpP phase 2→3, tmpI phase 2.
        ((discardStreak = 0), (tmpP = false), (tmpI = "male"), (tmpP = 0.25));
        company.flags.sponsoredWomenInTech && (tmpP = 0.5);
        rng.random() < tmpP && (tmpI = "female");
        // Nổi tiếng: chọn bảng theo tỉ lệ Tech/Design (lệch hơn 2:1 → bảng chuyên);
        // tmpP phase 4: isFamous.
        do
          tmpQ
            ? ((pickedName =
                0.5 > tmpS / tmpM
                  ? "female" === tmpI
                    ? famousFemaleDesignNames.pickRandom(rng)
                    : famousMaleDesignNames.pickRandom(rng)
                  : 0.5 > tmpM / tmpS
                    ? "female" === tmpI
                      ? famousFemaleTechNames.pickRandom(rng)
                      : famousMaleTechNames.pickRandom(rng)
                    : "female" === tmpI
                      ? famousFemaleAllRoundNames.pickRandom(rng)
                      : famousMaleAllRoundNames.pickRandom(rng)),
              (tmpP = true))
            : ((pickedName =
                "female" === tmpI
                  ? femaleFirstNames.pickRandom(rng) + " " + lastNames.pickRandom(rng)
                  : maleFirstNames.pickRandom(rng) + " " + lastNames.pickRandom(rng)),
              (tmpP = false));
        while (-1 != usedNames.indexOf(pickedName));
        usedNames.push(pickedName);
        tmpO *= Character.BASE_SALARY_PER_LEVEL;
        tmpO += 0.2 * tmpO * rng.random() * rng.randomSign();
        tmpO = 1e3 * Math.floor(tmpO / 1e3);
        applicants.push({
          name: pickedName,
          qualityFactor: qualityFactor,
          technologyFactor: tmpS / 500,
          designFactor: tmpM / 500,
          researchFactor: tmpR,
          speedFactor: speedFactor,
          salary: tmpO,
          isFamous: tmpP,
          sex: tmpI,
        });
      }
    }
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.staffApplicantsGenerated, {
      applicants: applicants,
      settings: searchData,
      rng: rng,
    });
    return applicants;
  };
  // Hộp thoại chọn ứng viên (royalSlider) → OK thuê người ở slide đang hiển thị
  // (tra ngược theo text .staffName).
  // tmpF: (1) container slider trong dialog → (2) options của showModalContent.
  UI.showHireStaff = function (notification, onClosed) {
    let dialog = $("#hireStaffDialog"),
      applicants = UI._generateJobApplicants(),
      tmpF = dialog.find(".applicantSliderContainer"),
      slider = buildStaffSlider(tmpF, applicants);
    dialog.find(".okButton").clickExclOnce(function () {
      const selectedName = dialog.find(".rsActiveSlide").find(".staffName").text(),
        applicant = applicants.first(function (candidate) {
          return candidate.name == selectedName;
        });
      UI._hireStaff(applicant);
      UI.closeModal();
    });
    tmpF = {
      disableCheckForNotifications: true,
      close: true,
      onClose: function () {
        GameManager.uiSettings.findStaffData = undefined;
        runtimeGlobals.VisualsManager.refreshHiringButtons();
        GameManager.removeFromActiveNotifications(notification);
        GameManager.resume(true);
        onClosed && onClosed();
      },
    };
    PlatformShim.ISWIN8
      ? slider.gdSlider()
      : (tmpF.onOpen = function () {
          slider.gdSlider();
        });
    UI.showModalContent("#hireStaffDialog", tmpF);
  };
  // Dựng royalSlider thẻ nhân sự từ #staffTemplate — dùng chung cho ứng viên lẫn staff
  // hiện có (Character có experience → level theo XP; applicant → 5 × qualityFactor).
  // tmpA (tham số): (1) container cần đổ slider → (2) template #staffTemplate.
  // tmpC (tham số thứ 3 — call site không truyền): container royalSlider.
  // tmpK: (1) level (số lẻ) → (2) % rộng thanh Design.
  // tmpL: (1) điểm Design → (2) % rộng thanh Tech.
  buildStaffSlider = function (tmpA, staffList, tmpC) {
    tmpA.empty();
    tmpC = $('<div class="applicantContainer royalSlider rsDefaultInv"></div>');
    tmpA.append(tmpC);
    tmpA = $("#staffTemplate");
    for (let i = 0; i < staffList.length; i++) {
      let entry = staffList[i],
        card = tmpA.clone();
      // QUIRK: gán id = void 0 (ra id="undefined") thay vì xoá attribute — giữ.
      card[0].id = undefined;
      card.find(".staffName").text(entry.name);
      let tmpK = entry.experience
        ? runtimeGlobals.LevelCalculator.getLevelFractional(entry.experience)
        : 5 * entry.qualityFactor;
      card.find(".staffQ").text("Level: ".localize() + Math.floor(tmpK));
      card.find(".staffS").text(Math.floor(500 * entry.speedFactor));
      let tmpL = 500 * entry.designFactor,
        techPoints = 500 * entry.technologyFactor;
      card.find(".staffD").text(Math.floor(tmpL));
      card.find(".staffT").text(Math.floor(techPoints));
      tmpK = 100 / ((tmpL + techPoints) / tmpL);
      tmpL = 100 / ((tmpL + techPoints) / techPoints);
      card.find(".staffDBar").css("width", tmpK - 1 + "%");
      card.find(".staffTBar").css("width", tmpL - 1 + "%");
      card.find(".staffR").text(Math.floor(500 * entry.researchFactor));
      card
        .find(".staffSalary")
        .text("{0} per month".localize().format(UI.getShortNumberString(entry.salary)));
      tmpC.append(card);
    }
    return tmpC;
  };
  // Thuê: tạo Character từ applicant (slot lấy từ findStaffData), CẢ ĐỘI hiện có
  // −0.4 efficiency, người mới efficiency 0.05, hẹn vacation đầu sau 48 tuần game;
  // >2 nhân viên thì mở hợp đồng cỡ vừa.
  // tmpC: (1) level lẻ = 5 × qualityFactor → (2) Character mới.
  UI._hireStaff = function (applicant) {
    let company, tmpC;

    ((company = GameManager.company),
      (tmpC = 5 * applicant.qualityFactor),
      (tmpC = new Character({
        id: GameManager.getGUID(),
        name: applicant.name,
        dF: applicant.designFactor,
        tF: applicant.technologyFactor,
        speedF: applicant.speedFactor,
        qualityF: Math.floor(tmpC) / 5,
        experience: runtimeGlobals.LevelCalculator.getXpForLevel(tmpC),
        researchF: applicant.researchFactor,
        salary: applicant.salary,
        efficiency: 0.05,
        slot: GameManager.uiSettings.findStaffData.slot,
        sex: applicant.sex,
      })));
    GameManager.setBodyAndHead(tmpC);
    tmpC.flags.hiredTimestamp = GameManager.gameTime;
    tmpC.flags.nextVacation = GameManager.gameTime + 48e3 * GameManager.SECONDS_PER_WEEK;
    tmpC.flags.workload = 0;
    GameManager.uiSettings.findStaffData = null;
    company.staff.forEach((member) => {
      member.adjustEfficiency(-0.4);
    });
    company.staff.push(tmpC);
    company.workstations = WorkstationService.normalizeCompanyWorkstations(company);
    runtimeGlobals.Tutorial.staffHired();
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.staffHired, {
      character: tmpC,
      applicant: applicant,
    });
    runtimeGlobals.VisualsManager.reloadAllCharacters();
    GameManager.company.staff[GameManager.company.staff.length - 1].startAnimations();
    runtimeGlobals.Research.checkForNewResearch();
    runtimeGlobals.VisualsManager.addComputer(tmpC);
    runtimeGlobals.VisualsManager.refreshHiringButtons();
    runtimeGlobals.VisualsManager.refreshTrainingOverlays();
    2 < GameManager.company.staff.length && GameManager.enableMediumContracts();
    GameManager.checkEnterpriseContractsUnlock();
    UI.reset();
    applicant.isFamous &&
      runtimeGlobals.Achievements.activate(runtimeGlobals.Achievements.hireSomeoneFamous);
  };
  // Đuổi việc = chèn decision notification fireEmployee lên ĐẦU hàng đợi.
  UI.showFireStaffPrompt = function (character) {
    GameManager.company.notifications.insertAt(
      0,
      DecisionNotifications.fireEmployee.getNotification(GameManager.company, character)
    );
  };
  // Danh sách nhân viên hiện có (dùng lại buildStaffSlider, không thao tác gì thêm).
  // tmpB: (1) dialog #staffListDialog → (2) options của showModalContent.
  UI.showStaffList = function (onClosed) {
    let tmpB = $("#staffListDialog"),
      sliderContainer = tmpB.find(".staffSliderContainer"),
      slider = buildStaffSlider(sliderContainer, GameManager.company.staff);
    tmpB.find(".okButton").clickExclOnce(function () {
      UI.closeModal();
    });
    tmpB = {
      disableCheckForNotifications: false,
      close: true,
      onClose: function () {
        onClosed && onClosed();
      },
    };
    PlatformShim.ISWIN8
      ? slider.gdSlider()
      : (tmpB.onOpen = function () {
          slider.gdSlider();
        });
    UI.showModalContent("#staffListDialog", tmpB);
  };
  // Bảng tên ứng viên nổi tiếng (nhại người thật trong ngành) — chia Tech/Design/
  // cân bằng × nam/nữ; tên thường ghép từ first + last name phổ biến.
  ((famousMaleTechNames =
    "Sip Meyer;Christoph Sowyer;James E. Garmack;Johnny Rome;James Di Margiti;Mick Brash;David Draben;Hasir Nebelli;Andres Lamot;Scott Rro;Ben Silverman;Martin Person;Tom References".split(
      ";"
    )),
    (famousMaleDesignNames =
      "Jerry Sole;Richard Chariott;Bill Bright;Christian Robertson;Eric Robertson;Dennis Avelone;Drew Darpyshyn;David Drossman;Peter Polynox;Migeru Mayomoto;Tom Schofer;Ron Raglow;Eduard McGillen;Markus Stonefeather;Bill J. Allen;Jona Chen;Paul Reed;James Romeo".split(
        ";"
      )),
    (famousMaleAllRoundNames =
      "Warden Vector;Ricky Rartle;Leeroy Rubshaw;Kevin Flin;Ralph Koster;Joe Smodley;Jack Long;Allen Low;Clinton Harris;Arthur Bee;Phillip Fesh;Paul Pres;Kyle Stabler;Ronny Garmel;Dennis Habbabis;Chris Maley;Mark Torris;Tony Rodriguez;Arnt Johnson;Dino Watty".split(
        ";"
      )),
    (famousFemaleTechNames =
      "Dana Benten;Anna Eastfall;Corinne Jo;Anne Kitnis;Tomara Minar;Jane Lean;Caroline Saw;Timea Habori;Laura Bridge;Raddy Janenova;Amy Philipa;Zoe Zamms".split(
        ";"
      )),
    (famousFemaleDesignNames =
      "Erica Robinson;Kim Swoft;Brenda Wrathbate;Robin Kunecke;Amy Nenning;Tracey Halferton;Yoko Hanno;Laura Brenda;Amanda Triggs;Kiri Wolftill;Lucy Broadshaw;Aurelia Dupont;Riana Ratchett".split(
        ";"
      )),
    (famousFemaleAllRoundNames =
      "Jane Janeson;Cherie Ray Garner;Jade Haymond;Kelly Santareno;Joan Red;Susie Manly;Emilia Ridgepath;Pauline Zobeck;Rina Brok;Jennifer Cavanagh;Beverly Larand;Laureen Kamo;Heather Hailey".split(
        ";"
      )),
    (femaleFirstNames =
      "Mary Patricia Linda Barbara Elizabeth Jennifer Susan Margaret Dorothy Liza Nancy Karen Betty Helen Sandra Donna Carol Ruth Sharon Michelle Laura Sarah Kimberly Deborah Jessica Shirley Cynthia Angela Melissa Brenda Amy Anna Rebecca Virginia Kathleen Pamela Martha Debra Amanda Stephanie Carolyn Christine Marie Janet Catherine Frances Ann Joyce Diane Alice Julie Heather Teresa Doris Gloria Evelyn Jean Cheryl Katherine Joan Ashley Judith Rose Janice Kelly Nicole Judy Christina Kathy Theresa Beverly Denise Tammy Irene Jane Lori Rachel Marilyn Andrea Kathryn Louise Sara Anne Jacqueline Wanda Bonnie Julia Ruby Lois Tina Phyllis Norma Paula Diana Annie Lillian Emily Robin Peggy Crystal Gladys Rita Dawn Connie Florence Tracy Edna Tiffany Carmen Rosa Cindy Grace Wendy Victoria Edith Kim Sherry Sylvia Josephine Thelma Shannon Ethel Ellen Elaine Marjorie Carrie Charlotte Monica Esther Pauline Emma Juanita Anita Rhonda Hazel Amber Eva Debbie April Leslie Clara Lucille Jamie Joanne Eleanore Valerie Danielle Megan Alicia Suzanne Michele Gail Bertha Darlene Veronica Jill Erin Lauren Cathy Joann Lorraine Lynn Sally Regina Erica Beatrice Dolores Bernice Audrey Yvonne Annette June Samantha Marion Dana Stacy Ana Renee Ida Vivian Roberta Holly Brittany Melanie Loretta Yolanda Jeanette Laurie Katie Kristen Vanessa Alma Sue Elsie Beth".split(
        " "
      )),
    (maleFirstNames =
      "Jacob Michael Joshua Matthew Daniel Christopher Andrew Ethan Joseph William Anthony David Alexander Nicholas Ryan Tyler James John Jonathan Noah Brandon Christian Dylan Samuel Benjamin Nathan Zachary Logan Justin Gabriel Jose Austin Kevin Elijah Caleb Robert Thomas Jordan Cameron Jack Hunter Jackson Angel Isaiah Evan Isaac Mason Luke Jason Gavin Jayden Aaron Connor Aiden Aidan Kyle Juan Charles Luis Adam Lucas Brian Eric Adrian Nathaniel Sean Alex Carlos Ian Bryan Owen Landon Julian Chase Cole Diego Jeremiah Steven Sebastian Xavier Timothy Carter Wyatt Brayden Blake Hayden Devin Cody Richard Seth Dominic Jaden Antonio Miguel Liam Patrick Carson Jesse Tristan Alejandro Henry Victor Trevor Bryce Jake Riley Colin Jared Jeremy Mark Caden Garrett Parker Marcus Vincent Kaleb Kaden Brady Colton Kenneth Joel Oscar Josiah Jorge Cooper Ashton Tanner Eduardo Paul Edward Ivan Preston Maxwell Alan Levi Stephen Grant Nicolas Omar Dakota Alexis George Collin Eli Spencer Gage Max Cristian Ricardo Derek Micah Brody Francisco Nolan Ayden Dalton Shane Peter Damian Jeffrey Brendan Travis Fernando Peyton Conner Andres Javier Giovanni Shawn Braden Jonah Bradley Cesar Emmanuel Manuel Edgar Erik Mario Edwin Johnathan Devon Erick Wesley Oliver Trenton Hector Malachi Jalen Raymond Gregory Abraham Elias Leonardo Sergio Donovan Colby Marco Bryson Martin".split(
        " "
      )),
    (lastNames =
      "Smith Johnson Williams Jones Brown Davis Miller Wilson Moore Taylor Anderson Thomas Jackson White Harris Martin Thompson Garcia Martinez Robinson Clark Rodriguez Lewis Lee Walker Hall Allen Young Hernandez King Wright Lopez Hill Scott Green Adams Baker Gonzalez Nelson Carter Mitchell Perez Roberts Turner Phillips Campbell Parker Evans Edwards Collins Stewart Sanchez Morris Rogers Reed Cook Morgan Bell Murphy Bailey Rivera Cooper Richardson Cox Howard Ward Torres Peterson Gray Ramirez James Watson Brooks Kelly Sanders Price Bennett Wood Barnes Ross Henderson Coleman Jenkins Perry Powell Long Patterson Hughes Flores Washington Butler Simmons Foster Gonzales Bryant Alexander Russell Griffin Diaz Hayes Myers Ford Hamilton Graham Sullivan Wallace Woods Cole West Jordan Owens Reynolds Fisher Ellis Harrison Gibson Mcdonald Cruz Marshall Ortiz Gomez Murray Freeman Wells Webb Simpson Stevens Tucker Porter Hunter Hicks Crawford Henry Boyd Mason Morales Kennedy Warren Dixon Ramos Reyes Burns Gordon Shaw Holmes Rice Robertson Hunt Black Daniels Palmer Mills Nichols Grant Knight Ferguson Rose Stone Hawkins Dunn Perkins Hudson Spencer Gardner Stephens Payne Pierce Berry Matthews Arnold Wagner Willis Ray Watkins Olson Carroll Duncan Snyder Hart Cunningham Bradley Lane Andrews Ruiz Harper Fox Riley Armstrong Carpenter Weaver Greene Lawrence Elliott Chavez Sims Austin Peters Kelley Franklin Lawson Fields Gutierrez Ryan Schmidt Carr Vasquez Castillo Wheeler Chapman Oliver Montgomery Richards Williamson Johnston Banks Meyer Bishop Mccoy Howell Alvarez Morrison Hansen Fernandez Garza Harvey Little Burton Stanley Nguyen George Jacobs Reid Kim Fuller Lynch Dean Gilbert Garrett Romero Welch Larson Frazier Burke Hanson Day Mendoza Moreno Bowman Medina Fowler Brewer Hoffman Carlson Silva Pearson Holland Douglas Fleming Jensen Vargas Byrd Davidson Hopkins May Terry Herrera Wade Soto Walters Curtis Neal Caldwell Lowe Jennings Barnett Graves Jimenez Horton Shelton Barrett Obrien Castro Sutton Gregory Mckinney Lucas Miles Craig Rodriquez Chambers Holt Lambert Fletcher Watts Bates Hale Rhodes Pena Beck Newman Haynes Mcdaniel Mendez Bush Vaughn Parks Dawson Santiago Norris Hardy Love Steele Curry Powers Schultz Barker Guzman Page Munoz Ball Keller Chandler Weber Leonard Walsh Lyons Ramsey Wolfe Schneider Mullins Benson Sharp Bowen Daniel Barber Cummings Hines Baldwin Griffith Valdez Hubbard Salazar Reeves Warner Stevenson Burgess Santos Tate Cross Garner Mann Mack Moss Thornton Dennis Mcgee Farmer Delgado Aguilar Vega Glover Manning Cohen Harmon Rodgers Robbins Newton Todd Blair Higgins Ingram Reese Cannon Strickland Townsend Potter Goodwin Walton Rowe Hampton Ortega Patton Swanson Joseph Francis Goodman Maldonado Yates Becker Erickson Hodges Rios Conner Adkins Webster Norman Malone Hammond Flowers Cobb Moody Quinn Blake Maxwell Pope Floyd Osborne Paul Mccarthy Guerrero Lindsey Estrada Sandoval Gibbs Tyler Gross Fitzgerald Stokes Doyle Sherman Saunders Wise Colon Gill Alvarado Greer Padilla Simon Waters Nunez Ballard Schwartz Mcbride Houston Christensen Klein Pratt Briggs Parsons Mclaughlin Zimmerman French Buchanan Moran Copeland Roy Pittman Brady Mccormick Holloway Brock Poole Frank Logan Owen Bass Marsh Drake Wong Jefferson Park Morton Abbott Sparks Norton Huff Clayton Massey Lloyd Figueroa Carson Bowers Roberson Barton Tran Lamb Harrington Casey Boone Cortez Clarke Mathis Singleton Wilkins Cain Bryan Underwood Hogan Mckenzie Collier Luna Phelps Mcguire Allison Bridges Wilkerson Nash Summers Atkins".split(
        " "
      )));
  UI.getRandomMaleFirstName = function () {
    return maleFirstNames.pickRandom();
  };
  UI.getRandomFemaleFirstName = function () {
    return femaleFirstNames.pickRandom();
  };
})();
