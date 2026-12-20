import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
// Moving this array parameter would still serve only the fallback.
// Keep the original binding and avoid an extra local declaration.
export function read([{
  data: {
    find
  } = {
    find: _findMaybeArray(load())
  }
}]) {
  return find;
}