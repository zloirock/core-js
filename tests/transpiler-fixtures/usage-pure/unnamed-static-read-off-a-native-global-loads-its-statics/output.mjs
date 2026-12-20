import _Array$from from "@core-js/pure/actual/array/from";
import _JSON$stringify from "@core-js/pure/actual/json/stringify";
// Object[name] reads an unknown static, and List.from calls the inherited Array.from with the subclass
// receiver.
// The static reads in format and serialize use their parameters, and Math is handed to another function.
export const picked = Object[name](source);
class List extends Array {}
export const made = _Array$from.call(List, items);
export function format(S) {
  return S.raw(parts);
}
format(String);
export function serialize(value, Codec = JSON) {
  return _JSON$stringify.call.call(Codec === JSON ? _JSON$stringify : Codec.stringify, Codec, value);
}
hand(Math);