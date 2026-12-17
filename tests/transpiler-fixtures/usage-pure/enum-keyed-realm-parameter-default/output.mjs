import _Array$from from "@core-js/pure/actual/array/from";
// The enum value names Array on the realm. Resolve the default before type
// stripping so the nested static read sees the same owner as a string key.
enum Keys {
  owner = 'Array'
}
export function read({
  from
} = {
  from: _Array$from
}) {
  return from;
}