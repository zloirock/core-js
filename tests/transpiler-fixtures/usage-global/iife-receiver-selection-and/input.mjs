// Passing `pick && Array` to a function that observes `arguments[0] === Array` exposes `Array`
// and loads its static family in usage-global (the pure twin locks keeping parameter reads native).
export const effects = [];
export const r = (() => {
  const pick = Math.random() < 2;
  return (function ({ from }) { void from; return arguments[0] === Array; })(pick && Array);
})();
