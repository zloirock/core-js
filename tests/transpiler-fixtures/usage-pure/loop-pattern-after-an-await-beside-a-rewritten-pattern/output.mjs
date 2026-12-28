import _at from "@core-js/pure/actual/instance/at";
import _JSON$parse from "@core-js/pure/actual/json/parse";
// A loop head destructures a method off a module binding that a type guard above narrows to a
// string, but an `await` stands between the guard and the loop, and the binding is assigned an
// array while the function is suspended. The loop sits in a function called at once from a
// declaration it shares with a rewritten static pattern: the build does not fail and `at` takes
// the generic helper, since the guard no longer describes the value.
let value = 'xy';
export async function read(ready) {
  if (typeof value !== 'string') return null;
  await ready;
  const parse = _JSON$parse;
  const first = (() => {
    for (const _ref of [value]) {
      const at = _at(_ref);
      return at;
    }
  })();
  return [parse, first];
}
export const pending = read(0);
value = [[7, 8]];