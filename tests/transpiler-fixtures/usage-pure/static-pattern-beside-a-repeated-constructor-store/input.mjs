// An exported writer can replace Array between two calls, so a static read needs a guard on the constructor.
// The saved constructor can also receive its own method through another holder, so that guard compares the
// method too. A pattern on the bare Array checks the constructor alone.
const Saved = Array;
export function bare(x) {
  const { from } = Array;
  return from(x);
}
export function saved(x) {
  const { of } = Saved;
  return of(x);
}
export function patch(v) {
  globalThis.Array = v;
}
