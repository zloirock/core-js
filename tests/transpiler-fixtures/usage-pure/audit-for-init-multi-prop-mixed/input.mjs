// `for`-loop init containing two independent destructuring declarators - a static property off
// `Array` and an instance property off `[0]` - each rewriting to its pure polyfill alias.
for (const { from } = Array, { at } = [0]; false;) { from([at(0)]); }
