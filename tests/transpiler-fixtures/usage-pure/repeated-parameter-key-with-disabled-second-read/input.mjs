// Only the second read opts out. The other read and the neighbouring static stay enabled.
function read({
  from: first,
  // core-js-disable-next-line
  from: second,
  of,
} = Array) {
  return [first, second, of];
}
