// No replacement is needed for length. Keep one default receiver
// while still providing the neighbouring static.
function read({
  length: first,
  // core-js-disable-next-line
  length: second,
  from,
} = Array) {
  return [first, second, from];
}
