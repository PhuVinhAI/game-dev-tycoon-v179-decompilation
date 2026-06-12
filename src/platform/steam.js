/**
 * Steam — cầu nối native Greenworks (Steamworks cho NW.js).
 * Thử require đúng binary theo HĐH (win/osx/linux 32-64). Nếu không có
 * binary hoặc init thất bại → mọi API trả về "không khả dụng" một cách êm.
 * API: isAvailable, saveTextToFile/readTextFromFile (Steam Cloud),
 * activateAchievement, getCurrentGameLanguage, api (raw greenworks).
 */
var Steam = {};
(function() {
  var greenworksApi = null,
    initAttempted = !1;
  if (!PlatformShim.ISWIN8 && PlatformShim.hasNode && PlatformShim.hasNode()) { try { greenworksApi = require("./steamIntegration/greenworks-win") } catch (e) { greenworksApi = null } if (!greenworksApi) try { greenworksApi = require("./steamIntegration/greenworks-osx64") } catch (e) { greenworksApi = null }
    if (!greenworksApi) try { greenworksApi = require("./steamIntegration/greenworks-osx") } catch (e) { greenworksApi = null }
    if (!greenworksApi) try { greenworksApi = require("./steamIntegration/64/greenworks-linux64") } catch (e) { greenworksApi = null }
    if (!greenworksApi) try { greenworksApi = require("./steamIntegration/32/greenworks-linux32") } catch (e) { greenworksApi = null } }
  // Kiểm tra Steam sẵn sàng chưa; lần gọi đầu sẽ initAPI() (chỉ thử một lần duy nhất)
  Steam.isAvailable = function(errorCallback) {
    if (!greenworksApi) return errorCallback && errorCallback("no steam integration available"),
      !1;
    if (!initAttempted) { var initSucceeded;
      initBlock: { if (!initAttempted) { initAttempted = !0; try { if (!greenworksApi.initAPI()) { greenworksApi = null;
              errorCallback && errorCallback("steam Init failed");
              initSucceeded = !1; break initBlock } } catch (initError) { greenworksApi = null;
            Logger.LogWarning("Steam initialization failed", initError, "Steam initialization failed".localize());
            // Quirk gốc: gọi chính exception thay vì errorCallback — giữ nguyên hành vi
            initError && initError("steam Init failed");
            initSucceeded = !1; break initBlock } } initSucceeded = !0 }
      if (!initSucceeded) return !1 }
    return !0
  };
  // Ghi file text lên Steam Cloud
  Steam.saveTextToFile = function(fileName, content, onSuccess, onError) { Steam.isAvailable(onError) && greenworksApi.saveTextToFile(fileName, content, onSuccess, onError) };
  // Đọc file text từ Steam Cloud
  Steam.readTextFromFile = function(fileName, onSuccess, onError, onUnavailable) { Steam.isAvailable(onUnavailable) && greenworksApi.readTextFromFile(fileName, onSuccess, onError, onUnavailable) };
  // Mở khóa achievement trên Steam (hiện alert khi debug ghg6 nếu lỗi)
  Steam.activateAchievement = function(achievementId, onSuccess) {
    Steam.isAvailable() &&
      greenworksApi.activateAchievement(achievementId, onSuccess, function(error) { GameFlags.ghg6 && PlatformShim.alert(error, "Error".localize()) })
  };
  // Ngôn ngữ hiện tại của Steam client (mặc định "en" nếu không có Steam)
  Steam.getCurrentGameLanguage = function(errorCallback) { return Steam.isAvailable(errorCallback) ? greenworksApi.getCurrentGameLanguage() : "en" };
  Steam.api = greenworksApi
})();
