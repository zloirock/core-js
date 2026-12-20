// Only the first read opts out. The other read and the neighbouring static stay enabled.
function read({
  // core-js-disable-next-line
  from: first,
  from: second,
  of,
} = Array) {
  return [first, second, of];
}
