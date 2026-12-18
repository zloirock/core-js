// With && the write targets out. Keep the polyfills for Array.from and
// Array.prototype.at. The same direct read still gets both with ||,
// even though the wrapper then replaces Array.from.
const out = {};
function configure(flag) {
  (flag && out).from = () => 'str';
}
configure(Array);
export const result = Array.from([7]).at(0);
