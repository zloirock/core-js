// A conditional write of a single literal key injects only that static (`es.array.from`),
// while an unknown parameter key injects whole-family global coverage for Object.
let key;
if (flag) key = "from";
use(Array[key]);
function f(key) {
  return Object[key];
}
use(f);
