// Read the receiver once, after the prefix and only on the taken
// branch. Its argument still needs the Array.from polyfill.
export function read(flag, getBox, items) {
  let at, x;
  flag && (before(), ({ values: { data: { at } = [] } = {}, x } = getBox(Array.from(items))), after(), 0);
  return [at, x];
}
