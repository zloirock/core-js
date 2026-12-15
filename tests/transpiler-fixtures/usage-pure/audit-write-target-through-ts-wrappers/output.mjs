import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The scope tracker may miss a write through a TS wrapper. Recover its path so both emitters
// see the array initializer and the string assignment. Neither read is array-only, and neither
// binding can hold an iterator.
export function f() {
  let a = [];
  // @ts-expect-error the write crosses the declared or narrowed type on purpose, and the read sees the runtime value
  a! = 's';
  let b = [];
  (b as any) = 's';
  // the bare spelling of the same write narrows to the string it reaches
  let c = [];
  // @ts-expect-error the write crosses the declared or narrowed type on purpose, and the read sees the runtime value
  c = 's';
  return [_at(a).call(a, 0), _includes(b).call(b, 's'), _atMaybeString(c).call(c, 0)];
}