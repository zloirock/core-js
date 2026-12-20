import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _padStartMaybeString from "@core-js/pure/actual/string/instance/pad-start";
// Ambiguous file with both top-level ESM `import` and CJS `module.exports`:
// ESM wins, and optional-chain memoization places `var _ref;` after the import block.
import { thing } from './m.js';
var _ref;
const x = null == (_ref = getArr()) ? void 0 : _flatMaybeArray(_ref).call(_ref);
const y = str == null ? void 0 : _padStartMaybeString(str).call(str, 8);
module.exports = {
  x,
  y,
  thing
};