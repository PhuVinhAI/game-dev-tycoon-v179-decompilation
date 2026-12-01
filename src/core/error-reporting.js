/**
 * ErrorReporting — stub báo lỗi (no-op).
 * Bản phát hành đã vô hiệu hóa việc gửi lỗi ra ngoài; giữ API để code khác gọi an toàn.
 */

import { publishRuntime } from "../runtime/compatibility.js";

let ErrorReporting = {};
(function () {
  // Không làm gì — chỗ chờ nếu sau này muốn gắn hệ thống báo lỗi riêng
  ErrorReporting.report = function (detail) {};
})();

publishRuntime({
  get ErrorReporting() {
    return ErrorReporting;
  },
  set ErrorReporting(value) {
    ErrorReporting = value;
  },
});

export { ErrorReporting };
