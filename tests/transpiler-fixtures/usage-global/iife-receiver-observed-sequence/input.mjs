// The sequenced argument runs its effect and supplies Array. The parameter reads from, and arguments[0]
// observes the constructor. Usage-global keeps the call intact.
export const effects = [];
export const r = (() => {
return (function ({ from } = Object) {
  return [from([4])[0], arguments[0] === Array];
})((effects.push("argument"), Array));
})();
