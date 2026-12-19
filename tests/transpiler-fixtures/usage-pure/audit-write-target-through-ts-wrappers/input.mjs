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
  return [a.at(0), b.includes('s'), c.at(0)];
}
