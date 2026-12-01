/**
 * FeatureSerializer — serialize feature nghiên cứu: lưu id + experience.
 * Load tra object thật trong Research rồi GHI experience từ save đè lên
 * (XP là trạng thái của người chơi, không phải data tĩnh).
 */

import { Research } from "../../domain/content/research/items.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let FeatureSerializer = {};
(function () {
  FeatureSerializer.load = function (data) {
    const item = Research.getAllItems().first(function (candidate) {
      return candidate.id === data.id;
    });
    if (item) return (undefined != data.experience && (item.experience = data.experience), item);
  };
  FeatureSerializer.save = function (feature) {
    const data = {};
    data.id = feature.id;
    undefined != feature.experience && (data.experience = feature.experience);
    return data;
  };
})();

publishRuntime({
  get FeatureSerializer() {
    return FeatureSerializer;
  },
  set FeatureSerializer(value) {
    FeatureSerializer = value;
  },
});

export { FeatureSerializer };
