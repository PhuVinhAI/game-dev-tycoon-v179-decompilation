/**
 * Booth — model gian hàng tại hội chợ E3 (id, hệ số thu hút, chi phí, bộ ảnh).
 * standFactor: hệ số nhân hype/fan khi thuê gian hàng này.
 * floorImage/bgImage/fgImage: ảnh sàn, hậu cảnh, tiền cảnh của scene hội chợ.
 */
"use strict";
import { publishRuntime } from "../../runtime/compatibility.js";

let Booth = function (id, name, standFactor, description, cost, floorImage, bgImage, fgImage) {
  this.id = id;
  this.name = name;
  this.standFactor = standFactor;
  this.description = description;
  this.cost = cost;
  this.floorImage = floorImage;
  this.bgImage = bgImage;
  this.fgImage = fgImage;
};

publishRuntime({
  get Booth() {
    return Booth;
  },
  set Booth(value) {
    Booth = value;
  },
});

export { Booth };
