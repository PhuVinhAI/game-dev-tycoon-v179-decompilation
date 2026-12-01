/**
 * Cầu nối giữa module core với TAG, mod và thư viện nạp bằng script thường.
 * Core dùng import cho phụ thuộc đã khởi tạo. Phụ thuộc vòng được tra khi gọi.
 */
export const runtimeGlobals = typeof globalThis === "undefined" ? window : globalThis;

export function publishRuntime(bindings, target = runtimeGlobals) {
  Object.defineProperties(target, Object.getOwnPropertyDescriptors(bindings));
}
