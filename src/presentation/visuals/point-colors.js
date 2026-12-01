/**
 * Hằng màu cho các "điểm" bay trên canvas (design/tech/research/bug)
 * + khai báo global VisualsManager (được đổ nội dung ở visuals-manager.js).
 */

import { publishRuntime } from "../../runtime/compatibility.js";

let DESIGN_POINTS_COLOR = "orange",
  TECHNOLOGY_POINTS_COLOR = "#00BFFF",
  RESEARCH_POINTS_COLOR = "#006AFF",
  BUGS_COLOR = "#FF6A00",
  VisualsManager = {};

publishRuntime({
  get DESIGN_POINTS_COLOR() {
    return DESIGN_POINTS_COLOR;
  },
  set DESIGN_POINTS_COLOR(value) {
    DESIGN_POINTS_COLOR = value;
  },
  get TECHNOLOGY_POINTS_COLOR() {
    return TECHNOLOGY_POINTS_COLOR;
  },
  set TECHNOLOGY_POINTS_COLOR(value) {
    TECHNOLOGY_POINTS_COLOR = value;
  },
  get RESEARCH_POINTS_COLOR() {
    return RESEARCH_POINTS_COLOR;
  },
  set RESEARCH_POINTS_COLOR(value) {
    RESEARCH_POINTS_COLOR = value;
  },
  get BUGS_COLOR() {
    return BUGS_COLOR;
  },
  set BUGS_COLOR(value) {
    BUGS_COLOR = value;
  },
  get VisualsManager() {
    return VisualsManager;
  },
  set VisualsManager(value) {
    VisualsManager = value;
  },
});

export {
  DESIGN_POINTS_COLOR,
  TECHNOLOGY_POINTS_COLOR,
  RESEARCH_POINTS_COLOR,
  BUGS_COLOR,
  VisualsManager,
};
