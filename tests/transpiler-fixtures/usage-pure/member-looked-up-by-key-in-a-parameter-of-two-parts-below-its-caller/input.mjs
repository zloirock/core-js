// Functions declared below their callers take the first member of a type made of two parts: the
// tuple says it is a list, the other part says it is a string. Both hold, so `at` and `includes`
// get the versions for any receiver.
interface First { 0: string }
function main(left, right) {
  use(named(left).at(0));
  use(inline(right).includes('a'));
}
function named(value: ([string[]] & First)[0]) {
  return value;
}
function inline(value: ([string[]] & { 0: string })[0]) {
  return value;
}
