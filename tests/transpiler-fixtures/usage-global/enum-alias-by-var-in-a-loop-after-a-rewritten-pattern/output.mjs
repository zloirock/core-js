import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.at";
// A `var` in a loop body starts with a static pattern and goes on to alias an enum. Only a `const` alias
// is followed to the enum, so the reverse mapping read through `a` is not narrowed: both families of
// `at` load. The unrelated field keeps its array `includes`.
enum E {
  X
}
const o = {
  rows: [1]
};
o.rows.includes(1);
for (let i = 0; i < 2; i++) {
  var {
      parse
    } = JSON,
    a = E;
  a[0].at(0);
}