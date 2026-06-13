Array.prototype.find || Object.defineProperty(Array.prototype, "find", {
  value: function(predicate) {
    if (this == null) {
      throw new TypeError('"this" is null or not defined');
    }
    var array = Object(this);
    var length = array.length >>> 0;
    if (typeof predicate != "function") {
      throw new TypeError("predicate must be a function");
    }
    var thisArg = arguments[1];
    for (var index = 0; index < length; index++) {
      var value = array[index];
      if (predicate.call(thisArg, value, index, array)) {
        return value;
      }
    }
  },
  configurable: true,
  writable: true
});
