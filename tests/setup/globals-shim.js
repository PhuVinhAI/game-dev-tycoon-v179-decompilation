/**
 * Minimal browser/NW globals for unit-testing extracted game logic.
 */
import { beforeEach } from 'vitest';

globalThis.localize = function (key, context) {
  if (context) return key;
  return key;
};

globalThis.GameFlags = { ghg6: false };

beforeEach(() => {
  // Reset per-test if needed
});
