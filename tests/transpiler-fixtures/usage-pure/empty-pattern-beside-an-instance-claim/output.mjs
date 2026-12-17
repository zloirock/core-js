import _at from "@core-js/pure/actual/instance/at";
// The empty pattern still reads and coerces the neighbouring property.
// Keep it after extracting the instance read.
const _ref = getObj();
const at = _at(_ref);
const {
  missing: {}
} = _ref;
use(at);