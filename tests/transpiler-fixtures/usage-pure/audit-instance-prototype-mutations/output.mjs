import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _Iterator from "@core-js/pure/actual/iterator/constructor";
import _Map from "@core-js/pure/actual/map/constructor";
import _Object$create from "@core-js/pure/actual/object/create";
import _Set from "@core-js/pure/actual/set/constructor";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
var _ref;
// Prototype writes retain the target and route constructors where needed. String reads
// observe an installed named method and fall back if it is absent. A compound ||= or ??=
// serves that implicit read once; &&= keeps its native filled-slot condition.
_Iterator.prototype.customDrop = patch1;
_Map.prototype.getOrUpsert ||= patch2;
export const m = new _Map();
_Set.prototype.intersection = _Set.prototype.intersection || patch3;
String.prototype.at = function (value, method, proto) {
  return proto = String.prototype, (typeof value === "string" || value === proto) && (method = "at") in proto ? (method = value[method]) && _atMaybeString(_Object$create(proto, {
    "at": {
      value: method
    }
  })) : _atMaybeString(value);
}(String.prototype) || patch4;
export const r1 = function (value, method, proto) {
  return proto = String.prototype, (typeof value === "string" || value === proto) && (method = "at") in proto ? (method = value[method]) && _at(_Object$create(proto, {
    "at": {
      value: method
    }
  })) : _at(value);
}(s).call(s, 1);
_flatMapMaybeArray(_ref = Array.prototype) || (_ref.flatMap = patch5);
// proxy-global chains name the same prototype through the global object
_globalThis.String.prototype.padStart = patch6;
// a symbol-keyed prototype patch shares the polyfilled symbol identity with the dispatch
String.prototype[_Symbol$iterator] = patch7;