import _Array$from from "@core-js/pure/actual/array/from";
// No replacement is needed for length. Keep one default receiver
// while still providing the neighbouring static.
function read({
  length: first,
  // core-js-disable-next-line
  length: second,
  from
} = (Array, {
  get length() {
    return Array.length;
  },
  from: _Array$from
})) {
  return [first, second, from];
}