import _Iterator from "@core-js/pure/actual/iterator/constructor";
import _Map from "@core-js/pure/actual/map/constructor";
import _Promise from "@core-js/pure/actual/promise/constructor";
import _Symbol from "@core-js/pure/actual/symbol";
// An `in` probe whose object is a container slot (class static, literal slot, array slot over a
// call or constructor) folds to `true` in pure; a computed const-bound key (`symbols[k]`) stays
// unfolded (`'for' in symbols[k]`) and imports the full `actual/symbol` namespace.
class K {
  static M = _Map;
}
const box = {
  M: K.M,
  P: _Promise
};
function iterator() {
  return _Iterator;
}
const symbols = {
  s: _Symbol
};
const k = 's';
const held = {
  A: Array
};
export const grouped = true;
export const attempted = true;
export const iterated = (iterator(), true);
export const keyed = 'for' in symbols[k];
export const isError = true;
export const fromAsync = true;