/**
 * EngineSerializer — serialize engine tự chế: copy nông toàn bộ thuộc tính,
 * riêng mảng parts đi qua EnginePartsSerializer (lưu id ↔ tra object).
 * Khi load, part không tra được (mod bị gỡ) sẽ bị filter bỏ.
 */

import { EnginePartsSerializer } from "./engine-parts-serializer.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let EngineSerializer = {};
(function () {
  EngineSerializer.load = function (data) {
    const engine = {};
    $.extend(engine, data);
    engine.parts = data.parts
      .map((part) => {
        return EnginePartsSerializer.load(part);
      })
      .filter((part) => {
        return part;
      });
    return engine;
  };
  EngineSerializer.save = function (engine) {
    const data = {};
    $.extend(data, engine);
    data.parts = engine.parts.map((part) => {
      return EnginePartsSerializer.save(part);
    });
    return data;
  };
})();

publishRuntime({
  get EngineSerializer() {
    return EngineSerializer;
  },
  set EngineSerializer(value) {
    EngineSerializer = value;
  },
});

export { EngineSerializer };
