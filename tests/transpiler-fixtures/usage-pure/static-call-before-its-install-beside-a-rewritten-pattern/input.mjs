// A static is called and then installed in the same function, and the call sits in a
// declaration it shares with a rewritten static pattern, so the declaration is split around the
// call. The build does not fail: the call takes the `Array.from` helper while no install has
// run, and the install itself stays a write to the native constructor.
export function install(shim, list) {
  const { parse } = JSON,
    made = Array.from(list);
  Array.from = shim;
  return [parse, made];
}
