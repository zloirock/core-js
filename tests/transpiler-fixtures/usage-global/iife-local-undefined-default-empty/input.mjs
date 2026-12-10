// An uninitialized local `var undefined` is provably undefined, so the IIFE default runs.
export function empty() {
  { var undefined; }
  return (({ from } = Array) => from([4]))(undefined);
}
