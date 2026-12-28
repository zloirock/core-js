import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.at";
// An exported `const` starts with a static pattern and goes on to alias an enum. The alias leaves the
// module, so the reverse mapping stays open: both families of `at` load. The unrelated field keeps its
// array `includes`.
enum E {
  X
}
const o = {
  rows: [1]
};
o.rows.includes(1);
export const {
    parse
  } = JSON,
  a = E;
E[0].at(0);