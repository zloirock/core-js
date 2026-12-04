// A spread supplies Array to the destructured parameter. The callee reads from and observes the supplied
// constructor through arguments[0]. Usage-global keeps the call intact.
export const effects = [];
export const r = (() => {
return (function ({ from } = Object) {
  return [from([4])[0], arguments[0] === Array];
})(...[Array]);
})();
