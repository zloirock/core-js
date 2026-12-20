// A local result does not shadow the default receiver.
// The first read still needs its polyfill when the second opts out.
function read({
  from: first,
  // core-js-disable-next-line
  from: second,
  of,
} = Array) {
  const result = [first, second, of];
  return result;
}
