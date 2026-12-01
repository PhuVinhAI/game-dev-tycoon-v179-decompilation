/**
 * TopicsSerializer — save chỉ giữ id của topic; load tra lại object thật
 * trong catalog Topics.topics (tránh lưu trùng data tĩnh vào save).
 */

import { Topics } from "../../domain/content/topics.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let TopicsSerializer = {};
(function () {
  TopicsSerializer.load = function (data) {
    return Topics.topics.first(function (topic) {
      return topic.id === data.id;
    });
  };
  TopicsSerializer.save = function (topic) {
    const data = {};
    data.id = topic.id;
    return data;
  };
})();

publishRuntime({
  get TopicsSerializer() {
    return TopicsSerializer;
  },
  set TopicsSerializer(value) {
    TopicsSerializer = value;
  },
});

export { TopicsSerializer };
