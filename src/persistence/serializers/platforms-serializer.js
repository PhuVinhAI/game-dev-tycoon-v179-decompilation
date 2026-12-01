/**
 * PlatformsSerializer — platform chính thức chỉ lưu id (tra lại catalog
 * Platforms.allPlatforms khi load); platform tự chế (isCustom) lưu nguyên object.
 * Không tra được id → log lỗi "thiếu mod?".
 */

import { Platforms } from "../../domain/content/platforms.js";
import { Logger } from "../../core/logger.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let PlatformsSerializer = {};
(function () {
  PlatformsSerializer.load = function (data) {
    if (data.isCustom) return data;
    const platform = Platforms.getPlatformById
      ? Platforms.getPlatformById(data.id)
      : Platforms.allPlatforms.first(function (candidate) {
          return candidate.id === data.id;
        });
    platform ||
      Logger.LogError(
        "Could not load platform with id {0} - perhaps a mod is missing?".format(data.id)
      );
    return platform;
  };
  PlatformsSerializer.save = function (platform) {
    if (platform.isCustom) return platform;
    const data = {};
    data.id = platform.id;
    return data;
  };
})();

publishRuntime({
  get PlatformsSerializer() {
    return PlatformsSerializer;
  },
  set PlatformsSerializer(value) {
    PlatformsSerializer = value;
  },
});

export { PlatformsSerializer };
