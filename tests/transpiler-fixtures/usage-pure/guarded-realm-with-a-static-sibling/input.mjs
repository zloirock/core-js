// Capture the guarded Array and its static sibling together.
// A second pass must not import a constructor for the unused read.
export function read(cond, custom) {
  const r = cond ? window : { Array: custom, Promise: window.Promise };
  const { Array: { from }, Promise: { all } } = r;
  return [from, all];
}
