// The build must complete: an exported `const` starts with a static pattern that pure rewrites and
// goes on to alias an enum, and the field read above it builds the write index before the declaration
// is split. The alias leaves the module, so the reverse mapping stays open: `at` takes the generic helper.
enum E { X }
const o = { rows: [1] };
o.rows.includes(1);
export const { parse } = JSON, a = E;
E[0].at(0);
