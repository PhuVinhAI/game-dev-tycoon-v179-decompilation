(function () {
  // Thêm các chủ đề có id và tên duy nhất. Mỗi chủ đề khai báo trọng số thể loại và đối tượng.
  // Có thể cung cấp iconUrl và missionOverrides.
  TechTycoon.addTopics = function (values) {
    if (!values) return;
    for (let i = 0; i < values.length; i++) {
      const topic = values[i];
      if (
        !Checks.checkPropertiesPresent(topic, ["name", "id", "genreWeightings", "audienceWeightings"]) ||
        !Checks.checkAudienceWeightings(topic.audienceWeightings) ||
        !Checks.checkGenreWeightings(topic.genreWeightings) ||
        !Checks.checkUniqueness(topic, "id", Topics.topics, true) ||
        !Checks.checkUniqueness(topic, "name", Topics.topics, true)
      ) {
        continue;
      }

      if (topic.missionOverrides && !Checks.checkMissionOverrides(topic.missionOverrides)) {
        continue;
      }

      Topics.topics.push(topic);
    }
  };
})();
