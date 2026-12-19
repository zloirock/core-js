// Static `Array.of` inside a spread argument keeps `es.array.of` observable alongside spread's `es.array.from`.
const effects = [];
let r;
const out = [];
const o = {
  make() {
    effects.push("callee");
    return Array;
  }
};
out.push(...o.make().of(3));
r = out;
export { r, effects };
