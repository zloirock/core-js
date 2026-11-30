import _Array$from from "@core-js/pure/actual/array/from";
import _Iterator from "@core-js/pure/actual/iterator";
import _JSON$rawJSON from "@core-js/pure/actual/json/raw-json";
import _Map from "@core-js/pure/actual/map";
import _Number$isFinite from "@core-js/pure/actual/number/is-finite";
import _Promise$try from "@core-js/pure/actual/promise/try";
// A dynamic assignment can install Array.from or leave it absent. The required call
// observes the installed slot and uses its ponyfill when the slot is missing.
import { key, obj, flag } from './keys.mjs';
Array[key] = function patched() {
  return [];
};
export const assigned = (!("from" in Array) ? {
  from: _Array$from.bind(Array)
} : Array).from('ab');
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
export const branchedFirst = (!("isFinite" in Number) ? {
  isFinite: _Number$isFinite
} : Number).isFinite(1);
export const branchedSecond = (!("rawJSON" in JSON) ? {
  rawJSON: _JSON$rawJSON
} : JSON).rawJSON('1');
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