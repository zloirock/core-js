import _Array$from from "@core-js/pure/actual/array/from";
import _JSON$stringify from "@core-js/pure/actual/json/stringify";
// An unnamed static read may select any own static of its native global.
// Global usage loads those statics and their dependencies; prototype methods need separate usage.
// Member, destructured, inherited and parameter reads retain the same static obligation.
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