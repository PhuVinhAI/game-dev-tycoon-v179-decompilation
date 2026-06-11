/**
 * Bootstrap — chỗ dành sẵn cho entry esbuild (import graph) trong tương lai.
 * KHÔNG nằm trong build hiện tại: build.mjs nối file theo build/parts.json.
 * Khi nào chuyển sang bundle ES modules thật sự thì bật cờ này (xem README).
 */
export const USE_SPLIT_MODULES = false;
