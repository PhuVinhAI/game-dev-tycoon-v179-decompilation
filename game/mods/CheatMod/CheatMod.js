(function () {
  const ready = function () {
    console.log("CheatMod is ready for action");
  };

  const error = function () {};

  TechTycoon.loadJs(["source/source.js"], ready, error);
})();
