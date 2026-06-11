/**
 * SpawnedPointsSerializer — serialize các "điểm" đang bay trên canvas của
 * nhân vật (design/tech/research/bug) để khôi phục đúng trạng thái khi load.
 * load/save giống nhau: copy duration, id, type, gameTime, delay.
 */
var SpawnedPointsSerializer = {};
(function() { SpawnedPointsSerializer.load = function(data) { var point = {};
    point.duration = data.duration;
    point.id = data.id;
    point.type = data.type;
    point.gameTime = data.gameTime;
    point.delay = data.delay; return point };
  SpawnedPointsSerializer.save = function(point) { var data = {};
    data.duration = point.duration;
    data.id = point.id;
    data.type = point.type;
    data.gameTime = point.gameTime;
    data.delay = point.delay; return data } })();
