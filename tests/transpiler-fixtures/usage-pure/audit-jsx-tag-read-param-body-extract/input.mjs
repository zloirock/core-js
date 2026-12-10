// Uppercase JSX tag names (`<From />`, `<Of.Sub />`) read the parameter binding in the default
// scope and block body extraction; lowercase intrinsic tags (`<keys />`), attribute names, and
// class member keys are not binding reads and still extract into the function body.
const tagRead = (function ({ from: From, ...rest } = Array, x = <From />) {
  return [From, x, rest];
})();

const memberRootRead = (function ({ of: Of, ...rest } = Array, x = <Of.Sub />) {
  return [Of, x, rest];
})();

const intrinsicTag = (function ({ keys, ...rest } = Object, x = <keys />) {
  return [keys, x, rest];
})();

const attributeName = (function ({ hasOwn: H, ...rest } = Object, x = <div H={1} />) {
  return [H, x, rest];
})();

const classMethodKey = (function ({ fromEntries, ...rest } = Object, x = class { fromEntries() {} }) {
  return [fromEntries, x, rest];
})();

const classFieldKey = (function ({ groupBy, ...rest } = Object, x = class { groupBy = 1; }) {
  return [groupBy, x, rest];
})();

export { tagRead, memberRootRead, intrinsicTag, attributeName, classMethodKey, classFieldKey };
