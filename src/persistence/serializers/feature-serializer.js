/**
 * FeatureSerializer — serialize feature nghiên cứu: lưu id + experience.
 * Load tra object thật trong Research rồi GHI experience từ save đè lên
 * (XP là trạng thái của người chơi, không phải data tĩnh).
 */
var FeatureSerializer = {};
(function() { FeatureSerializer.load = function(data) { var item = Research.getAllItems().first(function(candidate) { return candidate.id === data.id }); if (item) return void 0 != data.experience && (item.experience = data.experience), item };
  FeatureSerializer.save = function(feature) { var data = {};
    data.id = feature.id;
    void 0 != feature.experience && (data.experience = feature.experience); return data } })();
