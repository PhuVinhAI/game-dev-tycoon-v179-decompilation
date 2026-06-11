/**
 * Bootstrap entry — reserved for future esbuild import graph.
 *
 * Phase 2 uses concat build (build.mjs):
 *   00-header → 01-game-flags → 02-polyfills → remainder.js
 */
export const USE_SPLIT_MODULES = false;
