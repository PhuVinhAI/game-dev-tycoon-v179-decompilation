/**
 * EngineSerializer — serialize engine tự chế: copy nông toàn bộ thuộc tính,
 * riêng mảng parts đi qua EnginePartsSerializer (lưu id ↔ tra object).
 * Khi load, part không tra được (mod bị gỡ) sẽ bị filter bỏ.
 */
var EngineSerializer = {};
(function() { EngineSerializer.load = function(data) { var engine = {};
    $.extend(engine, data);
    engine.parts = data.parts.map(function(part) { return EnginePartsSerializer.load(part) }).filter(function(part) { return part }); return engine };
  EngineSerializer.save = function(engine) { var data = {};
    $.extend(data, engine);
    data.parts = engine.parts.map(function(part) { return EnginePartsSerializer.save(part) }); return data } })();
