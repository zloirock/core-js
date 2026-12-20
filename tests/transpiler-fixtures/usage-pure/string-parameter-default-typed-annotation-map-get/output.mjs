import _at from "@core-js/pure/actual/instance/at";
// A closed call passing `Map#get()` (`string[] | undefined`) keeps the string default live,
// so `Pick<string[], "at"> = "abc"` stays generic (`instance/at`) in pure mode.
function read(_ref: Pick<string[], 'at'> = 'abc') {
  let at = _at(_ref);
  return at;
}
export function run(x: Map<string, string[]>) {
  return read(x.get('x'));
}