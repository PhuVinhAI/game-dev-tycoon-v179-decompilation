/**
 * PlatformsSerializer — platform chính thức chỉ lưu id (tra lại catalog
 * Platforms.allPlatforms khi load); platform tự chế (isCustom) lưu nguyên object.
 * Không tra được id → log lỗi "thiếu mod?".
 */
var PlatformsSerializer = {};
(function() { PlatformsSerializer.load = function(data) { if (data.isCustom) return data; var platform = Platforms.getPlatformById ? Platforms.getPlatformById(data.id) : Platforms.allPlatforms.first(function(candidate) { return candidate.id === data.id });
    platform || Logger.LogError("Could not load platform with id {0} - perhaps a mod is missing?".format(data.id)); return platform };
  PlatformsSerializer.save = function(platform) { if (platform.isCustom) return platform; var data = {};
    data.id = platform.id; return data } })();
