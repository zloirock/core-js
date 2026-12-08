import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// User-owned `_ref2` referenced in a catch body forces the second destructured catch
// binding to skip `_ref2` and allocate `_ref3` instead.
const _ref2 = 'user-owned';
try {} catch (_ref) {
  let at = _at(_ref);
  console.log(_ref2);
  at(0);
}
try {} catch (_ref3) {
  let includes = _includes(_ref3);
  console.log(_ref2);
  includes(0);
}