import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Iterator from "@core-js/pure/actual/iterator";
import _Map from "@core-js/pure/actual/map";
import _Object$assign from "@core-js/pure/actual/object/assign";
import _Object$defineProperties from "@core-js/pure/actual/object/define-properties";
import _Object$defineProperty from "@core-js/pure/actual/object/define-property";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
import _Promise from "@core-js/pure/actual/promise";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
import _URL from "@core-js/pure/actual/url";
// A known mutator with an unreadable key can leave a required static absent. Array.from
// uses its ponyfill in that case and observes an installed value. The captured namespaces
// carry their own statics, while a call through an unknown mutator keeps Number.isFinite live.
import { key, descriptors, source, mutator } from './keys.mjs';
var _ref;
var _nativeArray$from = (_globalThis.Array || {}).from;
_Object$defineProperty(Array, key, {
  value: 1
});
export const defined = ((_ref = Array.from) === _nativeArray$from ? _Array$from : _ref).call(Array, 'ab');
_Object$defineProperties(_Map, descriptors);
export const multiDefined = _Map.groupBy([1], x => x);
_Object$assign(_Iterator, source, {
  [key]: 1
});
export const assigned = _Iterator.range(0, 3);
_Reflect$set(_Promise, key, 1);
export const reflected = _Promise.try(() => 1);
Object[mutator](Number, 'isFinite', {
  value: null
});
export const computedCallee = Number.isFinite(1);
// the optional-call mutator spelling classifies like its plain twin
_Object$defineProperty(_URL, key, {
  value: 1
});
export const optionalDefined = _URL.parse('https://a.io');
// the mutator namespace itself is only READ - its own statics keep substituting
export const control = _Object$groupBy([1], x => x);