import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Object$hasOwn from "@core-js/pure/actual/object/has-own";
var _ref;
var _nativeArray$from = (_globalThis.Array || {}).from;
// Read the conditional own field once and use the Array.from ponyfill only for the inherited original.
const key = _globalThis.ownFrom ? 'from' : 'other';
class List extends Array {
  static [key] = () => ['own'];
}
export const patch = _globalThis.patchFrom ? Array.from = () => ['patched'] : null;
export const value = (!_Object$hasOwn(List, "from") ? (_ref = List.from) === _nativeArray$from ? _Array$from : _ref : List.from).call(List, [7])[0];