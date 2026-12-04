// Object[name] reads an unknown static, and List.from calls the inherited Array.from with the subclass
// receiver.
// The static reads in format and serialize use their parameters, and Math is handed to another function.
export const picked = Object[name](source);
class List extends Array {}
export const made = List.from(items);
export function format(S) {
  return S.raw(parts);
}
format(String);
export function serialize(value, Codec = JSON) {
  return Codec.stringify(value);
}
hand(Math);
