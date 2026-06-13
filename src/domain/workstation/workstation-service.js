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
    PARTS = [
      { id: "cpu-basic-1", category: "cpu", name: "CPU cơ bản", tier: 1, cost: 0, maintenance: 0 },
      { id: "ram-basic-1", category: "ram", name: "RAM cơ bản", tier: 1, cost: 0, maintenance: 0 },
      { id: "gpu-basic-1", category: "gpu", name: "GPU cơ bản", tier: 1, cost: 0, maintenance: 0 },
      { id: "storage-basic-1", category: "storage", name: "Lưu trữ cơ bản", tier: 1, cost: 0, maintenance: 0 }
    ],
    PRESETS = [
      { id: DEFAULT_PRESET_ID, name: "Máy văn phòng cơ bản", parts: DEFAULT_PARTS, tier: 1, cost: 0, maintenance: 0 }
    ];

  WorkstationService.DEFAULT_PRESET_ID = DEFAULT_PRESET_ID;
  WorkstationService.DEFAULT_PARTS = DEFAULT_PARTS;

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
  WorkstationService.getDefaultPreset = function() {
    return PRESETS[0]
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
