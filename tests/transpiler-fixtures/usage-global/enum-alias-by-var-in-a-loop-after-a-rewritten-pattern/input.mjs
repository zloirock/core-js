// A `var` in a loop body starts with a static pattern and goes on to alias an enum. Only a `const` alias
// is followed to the enum, so the reverse mapping read through `a` is not narrowed: both families of
// `at` load. The unrelated field keeps its array `includes`.
enum E { X }
const o = { rows: [1] };
o.rows.includes(1);
for (let i = 0; i < 2; i++) {
  var { parse } = JSON, a = E;
  a[0].at(0);
}
