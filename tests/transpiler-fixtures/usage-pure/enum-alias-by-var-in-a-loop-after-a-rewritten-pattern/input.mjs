// The build must complete: a `var` in a loop body starts with a static pattern that pure rewrites and
// goes on to alias an enum, and the field read above it builds the write index before the declaration
// is split. Only a `const` alias is followed to the enum, so the reverse mapping read through `a` is not
// narrowed and `at` takes the generic helper.
enum E { X }
const o = { rows: [1] };
o.rows.includes(1);
for (let i = 0; i < 2; i++) {
  var { parse } = JSON, a = E;
  a[0].at(0);
}
