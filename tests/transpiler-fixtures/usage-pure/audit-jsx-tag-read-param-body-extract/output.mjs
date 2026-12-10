import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
import _Object$hasOwn from "@core-js/pure/actual/object/has-own";
import _Object$keys from "@core-js/pure/actual/object/keys";
// Uppercase JSX tag names (`<From />`, `<Of.Sub />`) read the parameter binding in the default
// scope and block body extraction; lowercase intrinsic tags (`<keys />`), attribute names, and
// class member keys are not binding reads and still extract into the function body.
const tagRead = function ({
  from: From,
  ...rest
} = Array, x = <From />) {
  return [From, x, rest];
}();
const memberRootRead = function ({
  of: Of,
  ...rest
} = Array, x = <Of.Sub />) {
  return [Of, x, rest];
}();
const intrinsicTag = function ({
  keys: _unused,
  ...rest
} = Object, x = <keys />) {
  let keys = _Object$keys;
  return [keys, x, rest];
}();
const attributeName = function ({
  hasOwn: _unused2,
  ...rest
} = Object, x = <div H={1} />) {
  let H = _Object$hasOwn;
  return [H, x, rest];
}();
const classMethodKey = function ({
  fromEntries: _unused3,
  ...rest
} = Object, x = class {
  fromEntries() {}
}) {
  let fromEntries = _Object$fromEntries;
  return [fromEntries, x, rest];
}();
const classFieldKey = function ({
  groupBy: _unused4,
  ...rest
} = Object, x = class {
  groupBy = 1;
}) {
  let groupBy = _Object$groupBy;
  return [groupBy, x, rest];
}();
export { tagRead, memberRootRead, intrinsicTag, attributeName, classMethodKey, classFieldKey };