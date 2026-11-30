import _globalThis from "@core-js/pure/actual/global-this";
import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
import _Number$isFinite from "@core-js/pure/actual/number/is-finite";
import _Object$create from "@core-js/pure/actual/object/create";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _String$raw from "@core-js/pure/actual/string/raw";
// a prototype patch names its constructor through the value canon, so the realm reached by an
// ALIAS records the same pair the bare spelling does. the key decides what the pair says: a
// readable one names the slot and leaves everything else alone, an unreadable one hides which
// member of the prototype was replaced. Statics stay independent. String dispatch observes
// the named 'at' patch; a dynamic Number key does not specifically name 'toFixed'.
const xs = {
  raw: ['']
};
const g = _globalThis;
g.String.prototype.at = patch;
_String$raw(xs);
(function (value, method, proto) {
  return proto = String.prototype, (typeof value === "string" || value === proto) && (method = "at") in proto ? (method = value[method]) && _atMaybeString(_Object$create(proto, {
    "at": {
      value: method
    }
  })) : _atMaybeString(value);
})('ab').call('ab', 0);
_globalThis.Number.prototype[key] = patch;
_Number$isFinite(1);
_toFixedMaybeNumber(1).call(1, 2);