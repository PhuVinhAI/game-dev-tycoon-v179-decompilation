/**
 * SpawnedPointsSerializer — serialize các "điểm" đang bay trên canvas của
 * nhân vật (design/tech/research/bug) để khôi phục đúng trạng thái khi load.
 * load/save giống nhau: copy duration, id, type, gameTime, delay.
 */

import { publishRuntime } from "../../runtime/compatibility.js";

let SpawnedPointsSerializer = {};
(function () {
  SpawnedPointsSerializer.load = function (data) {
    const point = {};
    point.duration = data.duration;
    point.id = data.id;
    point.type = data.type;
    point.gameTime = data.gameTime;
    point.delay = data.delay;
    return point;
  };
  SpawnedPointsSerializer.save = function (point) {
    const data = {};
    data.duration = point.duration;
    data.id = point.id;
    data.type = point.type;
    data.gameTime = point.gameTime;
    data.delay = point.delay;
    return data;
  };
})();

publishRuntime({
  get SpawnedPointsSerializer() {
    return SpawnedPointsSerializer;
  },
  set SpawnedPointsSerializer(value) {
    SpawnedPointsSerializer = value;
  },
});

export { SpawnedPointsSerializer };
