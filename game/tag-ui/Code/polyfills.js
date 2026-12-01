Array.prototype.find ||
  Object.defineProperty(Array.prototype, "find", {
    value: function (predicate) {
      if (this == null) {
        throw new TypeError('"this" is null or not defined');
      }
      const array = Object(this);
      const length = array.length >>> 0;
      if (typeof predicate != "function") {
        throw new TypeError("predicate must be a function");
      }
      const thisArg = arguments[1];
      for (let index = 0; index < length; index++) {
        let value = array[index];
        if (predicate.call(thisArg, value, index, array)) {
          return value;
        }
      }
    },
    configurable: true,
    writable: true,
  });
