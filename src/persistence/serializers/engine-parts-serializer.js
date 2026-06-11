/**
 * EnginePartsSerializer — save chỉ giữ id của engine part; load tra lại
 * object thật trong Research.getAllItems().
 */
var EnginePartsSerializer = {};
(function() { EnginePartsSerializer.load = function(data) { return Research.getAllItems().first(function(item) { return item.id === data.id }) };
  EnginePartsSerializer.save = function(part) { var data = {};
    data.id = part.id; return data } })();
