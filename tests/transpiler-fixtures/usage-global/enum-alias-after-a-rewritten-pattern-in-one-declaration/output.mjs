import "core-js/modules/es.array.includes";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.at";
// A `const` alias of an enum shares its declaration with a static pattern. The alias is a closed
// `const`, so the reverse mapping stays a string: the string `at` for the enum read, the array
// `includes` for the unrelated field.
enum E {
  X
}
const o = {
  rows: [1]
};
o.rows.includes(1);
const {
    parse
  } = JSON,
  a = E;
E[0].at(0);
export {};