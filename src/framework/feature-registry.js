/**
 * FeatureRegistry — điểm mở rộng cho tính năng mới (research, platform, mission…).
 * Mod/dev-mod đăng ký entry qua register(); các hook hiện là no-op cho tới khi
 * được "wire" vào code gameplay (Layer 4 — vd gọi applyResearch trong proceedOneWeek).
 * Entry tối thiểu: { id, onRegister?, research? }.
 */

import { Logger } from "../core/logger.js";
import { Research } from "../domain/content/research/items.js";
import { publishRuntime } from "../runtime/compatibility.js";

let FeatureRegistry = {};
(function () {
  const registry = FeatureRegistry;
  registry._entries = [];

  // Đăng ký một entry mới; bỏ qua nếu thiếu id hoặc id đã tồn tại
  registry.register = function (entry) {
    if (!entry || !entry.id) {
      Logger.LogError("FeatureRegistry.register: entry must have id");
      return;
    }
    if (
      registry._entries.some((e) => {
        return e.id === entry.id;
      })
    ) {
      Logger.LogInfo("FeatureRegistry: skipping duplicate id " + entry.id);
      return;
    }
    registry._entries.push(entry);
    if (entry.onRegister) entry.onRegister();
  };

  // Bản sao danh sách entry đã đăng ký
  registry.getAll = function () {
    return registry._entries.slice();
  };

  // Đưa các research đủ điều kiện hiển thị (canSee) vào catalog Research toàn cục
  registry.applyResearch = function (company) {
    registry._entries.forEach((e) => {
      if (e.research && e.research.canSee && e.research.canSee(company)) {
        Research[e.research.id] = e.research;
      }
    });
  };
})();

publishRuntime({
  get FeatureRegistry() {
    return FeatureRegistry;
  },
  set FeatureRegistry(value) {
    FeatureRegistry = value;
  },
});

export { FeatureRegistry };
