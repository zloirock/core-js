import _at from "@core-js/pure/actual/instance/at";
// Closure write `x = 'hello'` inside a `switch` discriminant with an UNBRACED `case 1: let x = 0;`
// shadow (without braces Babel attributes the discriminant write to the switch-scoped `let x`
// and leaves outer `x.constant === true`). Recovery restores the write and keeps `y.at(0)` generic `_at`.
export function viaRecoveredWrite(mk) {
  let x = [1, 2, 3];
  switch (mk(() => {
    // @ts-expect-error the write crosses the declared or narrowed type on purpose, and the read sees the runtime value
    x = 'hello';
  })) {
    case 1:
      let x = 0;
      mk(x);
  }
  const y: typeof x = x;
  return _at(y).call(y, 0);
}