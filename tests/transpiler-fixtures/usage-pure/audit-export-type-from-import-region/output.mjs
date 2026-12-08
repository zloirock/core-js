import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
// Type-only re-exports are erased by TypeScript, yet stay in the leading import
// header so injected `var _ref;` declarations are placed after them.
import { foo } from './lib-foo.mjs';
export type { Bar } from './types-bar.mjs';
export type * from './types-baz.mjs';
var _ref, _ref2;
declare function getArr(): unknown[];
const a = _atMaybeArray(_ref = getArr()).call(_ref, 0);
const b = _flatMaybeArray(_ref2 = getArr()).call(_ref2);