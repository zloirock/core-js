// `for (obj['at'] of xs)` rebinds `obj.at` each iteration on an array receiver: the loop body's
// `obj['at'](0)` reads whatever the user assigned, so it must not be polyfilled (without the
// head write, `obj['at'](0)` on `[1]` would emit `_atMaybeArray`).
function run(xs) {
  const obj = [1];
  for (obj['at'] of xs) {
    obj['at'](0);
  }
}
