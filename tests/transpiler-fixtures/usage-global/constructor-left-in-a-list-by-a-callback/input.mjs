// The callback may leave the constructor in the list it receives, so the static method of the
// built-in one is still needed after the call. A list of strings gets the string version of `at`
// after a callback that stores strings.
const types = [Array];
types.forEach((type, i, all) => {
  if (custom) all[i] = { from: () => 42 };
});
use(types[0].from('ab'));
const names = ['ab', 'cd'];
names.forEach((name, i, all) => {
  if (custom) all[i] = `${ name }!`;
});
function first() {
  const found = names.find(it => it);
  return found.at(0);
}
use(first());
