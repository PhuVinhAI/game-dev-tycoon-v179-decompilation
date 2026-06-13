/**
 * WorkstationService — nền dữ liệu Workstation theo slot trong Company.
 *
 * Workstation là hạ tầng của công ty, không phải tài sản của Character.
 * Slot 0 luôn là máy của player; slot nhân viên dùng 1..6.
 */
var WorkstationService = {};
(function() {
  var DEFAULT_PRESET_ID = "starter-office-pc",
    DEFAULT_PARTS = {
      cpu: "cpu-basic-1",
      ram: "ram-basic-1",
      gpu: "gpu-basic-1",
      storage: "storage-basic-1"
    },
    PART_CATEGORIES = ["cpu", "ram", "gpu", "storage"],
    RESALE_FACTOR = 0.5,
    PARTS = [
      { id: "cpu-basic-1", category: "cpu", name: "CPU cơ bản", tier: 1, cost: 0, maintenance: 0 },
      { id: "ram-basic-1", category: "ram", name: "RAM cơ bản", tier: 1, cost: 0, maintenance: 0 },
      { id: "gpu-basic-1", category: "gpu", name: "GPU cơ bản", tier: 1, cost: 0, maintenance: 0 },
      { id: "storage-basic-1", category: "storage", name: "Lưu trữ cơ bản", tier: 1, cost: 0, maintenance: 0 }
    ],
    PRESETS = [
      { id: DEFAULT_PRESET_ID, name: "Máy văn phòng cơ bản", description: "Máy cơ bản để mở một vị trí làm việc mới.", parts: DEFAULT_PARTS, tier: 1, cost: 5E4, maintenance: 0 },
      { id: "balanced-office-pc", name: "Máy văn phòng cân bằng", description: "Cấu hình ổn định cho nhân viên mới.", parts: DEFAULT_PARTS, tier: 2, cost: 9E4, maintenance: 0 },
      { id: "pro-office-pc", name: "Máy trạm mạnh", description: "Máy khởi điểm tốt hơn cho studio đang phát triển.", parts: DEFAULT_PARTS, tier: 3, cost: 15E4, maintenance: 0 }
    ];

  WorkstationService.DEFAULT_PRESET_ID = DEFAULT_PRESET_ID;
  WorkstationService.DEFAULT_PARTS = DEFAULT_PARTS;
  WorkstationService.RESALE_FACTOR = RESALE_FACTOR;

  WorkstationService.getPart = function(partId, category) {
    var part = PARTS.first(function(item) { return item.id === partId });
    if (!part && category) part = WorkstationService.getDefaultPart(category);
    return part
  };
  WorkstationService.getDefaultPart = function(category) {
    return PARTS.first(function(item) { return item.id === DEFAULT_PARTS[category] })
  };
  WorkstationService.getPreset = function(presetId) {
    return PRESETS.first(function(item) { return item.id === presetId }) || PRESETS[0]
  };
  WorkstationService.getPresetById = function(presetId) {
    return PRESETS.first(function(item) { return item.id === presetId }) || null
  };
  WorkstationService.getDefaultPreset = function() {
    return PRESETS[0]
  };
  WorkstationService.getAvailablePresets = function(company) {
    return PRESETS.slice()
  };
  WorkstationService.createDefaultWorkstation = function(slot, occupied) {
    return WorkstationService.createWorkstationFromPreset(slot, DEFAULT_PRESET_ID, occupied)
  };
  WorkstationService.createWorkstationFromPreset = function(slot, presetId, occupied) {
    var preset = WorkstationService.getPreset(presetId),
      parts = {};
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        partId = preset.parts && preset.parts[category] ? preset.parts[category] : DEFAULT_PARTS[category];
      parts[category] = WorkstationService.getPart(partId, category).id
    }
    return {
      slot: parseInt(slot, 10),
      presetId: preset.id,
      parts: parts,
      occupied: !0 === occupied,
      state: !0 === occupied ? "occupied" : "vacant"
    }
  };
  WorkstationService.getMaxStaffSlot = function(company) {
    if (!company || 2 > company.currentLevel) return 0;
    return 4 === company.currentLevel ? 6 : 4
  };
  WorkstationService.isStaffSlotAllowed = function(company, slot) {
    slot = parseInt(slot, 10);
    return 0 < slot && slot <= WorkstationService.getMaxStaffSlot(company)
  };
  WorkstationService.getFirstOpenStaffSlot = function(company) {
    if (!company || !company.staff) return null;
    if (1 < company.maxStaff && company.staff.length >= company.maxStaff) return null;
    var maxSlot = WorkstationService.getMaxStaffSlot(company);
    for (var slot = 1; slot <= maxSlot; slot++)
      if (!company.staff.some(function(member) { return member.slot == slot })) return slot;
    return null
  };
  WorkstationService.getWorkstation = function(company, slot) {
    if (!company) return null;
    company.workstations || (company.workstations = {});
    return company.workstations[slot] || null
  };
  WorkstationService.hasWorkstation = function(company, slot) {
    return !!WorkstationService.getWorkstation(company, slot)
  };
  WorkstationService.isStaffSearchLocked = function(slot) {
    var searchData = "undefined" != typeof GameManager && GameManager.uiSettings ? GameManager.uiSettings.findStaffData : null;
    return !!(searchData && searchData.slot == slot)
  };
  WorkstationService.isSlotOccupied = function(company, slot) {
    slot = parseInt(slot, 10);
    return !!(company && company.staff && company.staff.some(function(member) { return member && member.slot == slot }))
  };
  WorkstationService.canPurchasePresetForSlot = function(company, slot, presetId) {
    slot = parseInt(slot, 10);
    var preset = WorkstationService.getPresetById(presetId),
      reason = null;
    if (!company) reason = "no-company";
    else if (1 >= company.maxStaff) reason = "staff-management-locked";
    else if (company.staff && company.staff.length >= company.maxStaff) reason = "staff-cap-reached";
    else if (!WorkstationService.isStaffSlotAllowed(company, slot)) reason = "invalid-slot";
    else if (WorkstationService.hasWorkstation(company, slot)) reason = "slot-has-workstation";
    else if (company.staff && company.staff.some(function(member) { return member.slot == slot })) reason = "slot-occupied";
    else if (WorkstationService.isStaffSearchLocked(slot)) reason = "staff-search-running";
    else if (!preset) reason = "invalid-preset";
    else if (company.cash < preset.cost) reason = "not-enough-cash";
    return { ok: null === reason, reason: reason, preset: preset, slot: slot, cost: preset ? preset.cost : 0 }
  };
  WorkstationService.purchasePresetForSlot = function(company, slot, presetId) {
    var result = WorkstationService.canPurchasePresetForSlot(company, slot, presetId);
    if (!result.ok) return result;
    company.workstations || (company.workstations = {});
    company.adjustCash(-result.preset.cost, "Workstation".localize("cash log"));
    company.workstations[result.slot] = WorkstationService.createWorkstationFromPreset(result.slot, result.preset.id, !1);
    result.workstation = company.workstations[result.slot];
    return result
  };
  WorkstationService.markSlotVacant = function(company, slot) {
    var workstation = WorkstationService.getWorkstation(company, slot);
    workstation && (workstation.occupied = !1, workstation.state = "vacant");
    return workstation
  };
  WorkstationService.getWorkstationResaleValue = function(workstation) {
    if (!workstation) return 0;
    var preset = WorkstationService.getPreset(workstation.presetId),
      value = preset ? preset.cost : 0,
      parts = workstation.parts || {};
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var part = WorkstationService.getPart(parts[PART_CATEGORIES[i]], PART_CATEGORIES[i]);
      part && (value += part.cost || 0)
    }
    return Math.floor(value * RESALE_FACTOR)
  };
  WorkstationService.canSellWorkstation = function(company, slot) {
    slot = parseInt(slot, 10);
    var reason = null,
      workstation = company && company.workstations ? company.workstations[slot] : null;
    if (!company) reason = "no-company";
    else if (0 === slot) reason = "player-workstation";
    else if (!workstation) reason = "no-workstation";
    else if (WorkstationService.isSlotOccupied(company, slot) || workstation.occupied) reason = "slot-occupied";
    else if (WorkstationService.isStaffSearchLocked(slot)) reason = "staff-search-running";
    return { ok: null === reason, reason: reason, slot: slot, workstation: workstation, resaleValue: WorkstationService.getWorkstationResaleValue(workstation) }
  };
  WorkstationService.sellWorkstation = function(company, slot) {
    var result = WorkstationService.canSellWorkstation(company, slot);
    if (!result.ok) return result;
    company.adjustCash(result.resaleValue, "Workstation resale".localize("cash log"));
    delete company.workstations[result.slot];
    return result
  };
  WorkstationService.getStaffSlots = function(company) {
    var slots = [];
    if (!company || !company.staff) return slots;
    for (var i = 0; i < company.staff.length; i++) {
      var staffMember = company.staff[i];
      staffMember && 0 !== staffMember.slot && -1 === slots.indexOf(staffMember.slot) && slots.push(staffMember.slot)
    }
    return slots
  };
  WorkstationService.normalizeCompanyWorkstations = function(company) {
    var workstations = company && company.workstations ? company.workstations : {};
    workstations = normalizeWorkstationCollection(workstations);
    ensureWorkstation(workstations, 0, !0);
    var staffSlots = WorkstationService.getStaffSlots(company);
    for (var i = 0; i < staffSlots.length; i++) ensureWorkstation(workstations, staffSlots[i], !0);
    syncOccupancy(workstations, company ? company.staff : []);
    return workstations
  };
  WorkstationService.migrateCompanySave = function(companyData) {
    if (!companyData) return companyData;
    companyData.workstations = normalizeWorkstationCollection(companyData.workstations);
    ensureWorkstation(companyData.workstations, 0, !0);
    var staff = companyData.staff || [];
    for (var i = 0; i < staff.length; i++) {
      var staffMember = staff[i],
        slot = staffMember && void 0 !== staffMember.slot ? staffMember.slot : 0;
      if (0 !== slot) ensureWorkstation(companyData.workstations, slot, !0)
    }
    syncOccupancy(companyData.workstations, staff);
    return companyData
  };
  WorkstationService.serializeCompanyWorkstations = function(company) {
    var workstations = WorkstationService.normalizeCompanyWorkstations(company),
      data = {};
    for (var slot in workstations)
      if (workstations.hasOwnProperty(slot)) data[slot] = serializeWorkstation(workstations[slot]);
    return data
  };

  function normalizeWorkstationCollection(raw) {
    var workstations = {};
    raw || (raw = {});
    if ("[object Array]" === Object.prototype.toString.call(raw))
      for (var i = 0; i < raw.length; i++) {
        var item = normalizeWorkstation(raw[i]);
        item && (workstations[item.slot] = item)
      } else
        for (var slot in raw)
          if (raw.hasOwnProperty(slot)) {
            var workstation = normalizeWorkstation(raw[slot], slot);
            workstation && (workstations[workstation.slot] = workstation)
          }
    return workstations
  }

  function normalizeWorkstation(raw, fallbackSlot) {
    if (!raw) return null;
    var slot = void 0 !== raw.slot ? raw.slot : fallbackSlot;
    slot = parseInt(slot, 10);
    isNaN(slot) && (slot = 0);
    var preset = WorkstationService.getPreset(raw.presetId),
      parts = raw.parts || {},
      normalized = WorkstationService.createWorkstationFromPreset(slot, preset.id, !0 === raw.occupied);
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        part = WorkstationService.getPart(parts[category], category);
      normalized.parts[category] = part.id
    }
    normalized.state = raw.state || (!0 === normalized.occupied ? "occupied" : "vacant");
    if ("occupied" === normalized.state) normalized.occupied = !0;
    if ("vacant" === normalized.state) normalized.occupied = !1;
    return normalized
  }

  function ensureWorkstation(workstations, slot, occupied) {
    slot = parseInt(slot, 10);
    isNaN(slot) && (slot = 0);
    var workstation = workstations[slot];
    workstation || (workstation = WorkstationService.createDefaultWorkstation(slot, occupied), workstations[slot] = workstation);
    !0 === occupied && (workstation.occupied = !0, workstation.state = "occupied");
    return workstation
  }

  function syncOccupancy(workstations, staff) {
    var occupiedSlots = {};
    staff || (staff = []);
    for (var i = 0; i < staff.length; i++) {
      var slot = staff[i] && void 0 !== staff[i].slot ? parseInt(staff[i].slot, 10) : 0;
      isNaN(slot) && (slot = 0);
      occupiedSlots[slot] = !0
    }
    for (var key in workstations)
      if (workstations.hasOwnProperty(key)) {
        var workstation = workstations[key],
          occupied = !0 === occupiedSlots[workstation.slot];
        workstation.occupied = occupied;
        workstation.state = occupied ? "occupied" : "vacant"
      }
    workstations[0] && (workstations[0].occupied = !0, workstations[0].state = "occupied")
  }

  function serializeWorkstation(workstation) {
    return {
      slot: workstation.slot,
      presetId: workstation.presetId,
      parts: {
        cpu: workstation.parts.cpu,
        ram: workstation.parts.ram,
        gpu: workstation.parts.gpu,
        storage: workstation.parts.storage
      },
      occupied: workstation.occupied,
      state: workstation.state
    }
  }
})();
