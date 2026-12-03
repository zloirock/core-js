import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Iterator from "@core-js/pure/actual/iterator";
import _JSON$rawJSON from "@core-js/pure/actual/json/raw-json";
import _Map from "@core-js/pure/actual/map";
import _Number$isFinite from "@core-js/pure/actual/number/is-finite";
import _Promise$try from "@core-js/pure/actual/promise/try";
// A dynamic assignment can install Array.from or leave it absent. The required call
// observes the installed slot and uses its ponyfill when the slot is missing.
import { key, obj, flag } from './keys.mjs';
var _ref, _ref2, _ref3;
var _nativeArray$from = _nativeArray$from || [(_globalThis.Array || {}).from];
var _nativeNumber$isFinite = _nativeNumber$isFinite || [(_globalThis.Number || {}).isFinite];
var _nativeJSON$rawJSON = _nativeJSON$rawJSON || [(_globalThis.JSON || {}).rawJSON];
Array[key] = function patched() {
  return [];
};
export const assigned = (_nativeArray$from = _nativeArray$from || [(_globalThis.Array || {}).from], (_ref = Array.from) === _nativeArray$from[0] ? _Array$from : _ref).call(Array, 'ab');
// The separate presence test still reports the live slot.
export const probedIn = 'from' in Array;
delete _Map[key];
export const deleted = _Map.groupBy([1], x => x);
[_Iterator[key]] = [1];
export const destructured = _Iterator.range(0, 3);
// a for-in member head assigns the slot per iteration - same unreadable-key deopt
for (String[key] in obj);
export const iterated = String.raw({
  raw: ['x']
});
export const {
  raw: destructuredRaw
} = String;
// Either receiver can be written. Each required call tests its own slot.
(flag ? Number : JSON)[key] = () => 1;
export const branchedFirst = (_nativeNumber$isFinite = _nativeNumber$isFinite || [(_globalThis.Number || {}).isFinite], (_ref2 = Number.isFinite) === _nativeNumber$isFinite[0] ? _Number$isFinite : _ref2).call(Number, 1);
export const branchedSecond = (_nativeJSON$rawJSON = _nativeJSON$rawJSON || [(_globalThis.JSON || {}).rawJSON], (_ref3 = JSON.rawJSON) === _nativeJSON$rawJSON[0] ? _JSON$rawJSON : _ref3).call(JSON, '1');
// the optional-member delete spelling classifies like its plain twin
delete RegExp?.[key];
export const optionalDeleted = RegExp.escape('a');
// a SHADOWED receiver is a local, not the global - its write records nothing, so the
// same-named untouched builtin keeps its substitution (control and negative in one)
export function scoped(Promise) {
  Promise[key] = 1;
  return Promise;
}
export const control = _Promise$try(() => 1);