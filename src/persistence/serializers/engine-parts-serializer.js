/**
 * EnginePartsSerializer — save chỉ giữ id của engine part; load tra lại
 * object thật trong Research.getAllItems().
 */

import { Research } from "../../domain/content/research/items.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let EnginePartsSerializer = {};
(function () {
  EnginePartsSerializer.load = function (data) {
    return Research.getAllItems().first(function (item) {
      return item.id === data.id;
    });
  };
  EnginePartsSerializer.save = function (part) {
    const data = {};
    data.id = part.id;
    return data;
  };
})();

publishRuntime({
  get EnginePartsSerializer() {
    return EnginePartsSerializer;
  },
  set EnginePartsSerializer(value) {
    EnginePartsSerializer = value;
  },
});

export { EnginePartsSerializer };
