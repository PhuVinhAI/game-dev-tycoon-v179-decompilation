/**
 * Logger — ghi log lỗi bền vững (slot "errorLogs" trong DataStore, giữ 100
 * dòng cuối) + hiển thị cho người chơi:
 * - LogError/LogModError: alert chặn màn hình (kèm gợi ý báo support).
 * - LogWarning: overlay mờ dưới màn hình, tự tan sau ~5s.
 * - LogInfo: chỉ ghi log, không hiển thị.
 */

import { publishRuntime, runtimeGlobals } from "../runtime/compatibility.js";

let Logger = {};
(function () {
  let errorLogs = undefined;

  // Nạp log cũ từ DataStore (hỏng/thiếu thì bắt đầu mảng rỗng)
  Logger.load = function () {
    runtimeGlobals.DataStore.loadSlotAsync(
      "errorLogs",
      function (data) {
        if (data) {
          try {
            errorLogs = JSON.parse(data);
          } catch (e) {
            errorLogs = [];
          }
        } else {
          errorLogs = [];
        }
      },
      function () {
        errorLogs = [];
      }
    );
  };

  let saveInProgress = false;
  let saveQueued = false;

  // Ghi log async; nếu đang ghi dở thì xếp hàng ghi lại một lần sau khi xong
  Logger.save = function () {
    if (saveInProgress) {
      saveQueued = true;
    } else {
      const json = JSON.stringify(errorLogs);
      saveInProgress = true;
      runtimeGlobals.DataStore.saveToSlotAsync(
        "errorLogs",
        json,
        function () {
          saveInProgress = false;
          if (saveQueued) {
            saveQueued = false;
            Logger.save();
          }
        },
        function () {
          saveInProgress = false;
        }
      );
    }
  };

  // Thêm một dòng log {date, level, msg, stacktrace}; cắt còn 100 dòng mới nhất
  const pushLog = function (level, msg, err) {
    try {
      if (errorLogs) {
        err || (err = {});
        errorLogs.push({
          date: new Date().toISOString(),
          level: level,
          msg: msg,
          stacktrace: err.stack,
          number: err.number,
        });
        if (100 < errorLogs.length) {
          errorLogs.splice(0, errorLogs.length - 100);
        }
        Logger.save();
      }
    } catch (e) {}
  };

  Logger.LogModError = function (msg, err, display) {
    pushLog("MODERROR", msg, err);
    msg = display ? display : msg;
    err
      ? runtimeGlobals.PlatformShim.alert(msg + ": " + err, "Error".localize())
      : runtimeGlobals.PlatformShim.alert(msg, "Error".localize());
  };

  Logger.LogError = function (msg, err, display) {
    pushLog("ERROR", msg, err);
    msg = display ? display : msg;
    if (err) {
      msg += "\n" + err + "\n";
    }
    runtimeGlobals.PlatformShim.alert(msg, "Error".localize());
  };

  Logger.LogWarning = function (msg, err, display) {
    pushLog("WARNING", msg, err);
    msg = display ? display : msg;
    $("#gameErrorOverlay").css("top", runtimeGlobals.CanvasManager.backgroundCanvas.height - 60);
    $("#gameErrorOverlay")[0].innerText = msg;
    $("#gameErrorOverlay")
      .css("opacity", 0)
      .show()
      .transit({ opacity: 1 }, 1e3, function () {
        $("#gameErrorOverlay").transit({ opacity: 1 }, 3e3, function () {
          $("#gameErrorOverlay").transit({ opacity: 0 }, 1e3, function () {
            $("#gameErrorOverlay").hide();
          });
        });
      });
  };

  Logger.LogInfo = function (msg, err) {
    pushLog("INFO", msg, err);
  };
})();

publishRuntime({
  get Logger() {
    return Logger;
  },
  set Logger(value) {
    Logger = value;
  },
});

export { Logger };
