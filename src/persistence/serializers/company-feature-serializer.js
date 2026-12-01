/**
 * CompanyFeatureSerializer — serialize feature/mission đang chạy của công ty
 * (tiến độ làm việc dở dang). load/save giống hệt nhau: copy các field
 * id, lastUpdate, progress, type (+ missionType, duration nếu có).
 */

import { publishRuntime } from "../../runtime/compatibility.js";

let CompanyFeatureSerializer = {};
(function () {
  CompanyFeatureSerializer.load = function (data) {
    const feature = {};
    feature.id = data.id;
    feature.lastUpdate = data.lastUpdate;
    feature.progress = data.progress;
    feature.type = data.type;
    data.missionType && (feature.missionType = data.missionType);
    data.duration && (feature.duration = data.duration);
    return feature;
  };
  CompanyFeatureSerializer.save = function (feature) {
    const data = {};
    data.id = feature.id;
    data.lastUpdate = feature.lastUpdate;
    data.progress = feature.progress;
    data.type = feature.type;
    feature.missionType && (data.missionType = feature.missionType);
    feature.duration && (data.duration = feature.duration);
    return data;
  };
})();

publishRuntime({
  get CompanyFeatureSerializer() {
    return CompanyFeatureSerializer;
  },
  set CompanyFeatureSerializer(value) {
    CompanyFeatureSerializer = value;
  },
});

export { CompanyFeatureSerializer };
