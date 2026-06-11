/**
 * TopicsSerializer — save chỉ giữ id của topic; load tra lại object thật
 * trong catalog Topics.topics (tránh lưu trùng data tĩnh vào save).
 */
var TopicsSerializer = {};
(function() { TopicsSerializer.load = function(data) { return Topics.topics.first(function(topic) { return topic.id === data.id }) };
  TopicsSerializer.save = function(topic) { var data = {};
    data.id = topic.id; return data } })();
