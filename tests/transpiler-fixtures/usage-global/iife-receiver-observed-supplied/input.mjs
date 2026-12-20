// The call supplies Array explicitly. The pattern reads from, and arguments[0] observes the same constructor.
// Usage-global keeps the call intact.
export const effects = [];
export const r = (() => {
return (function ({ from } = Object) {
  return [from([4])[0], arguments[0] === Array];
})(Array);
})();
