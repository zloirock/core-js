// The build must complete: a `var` declaration in a loop body starts with a static pattern that pure
// rewrites, below two `typeof` guards, and the field read at the top builds the write index before
// the declaration is split. The guard still narrows `arg` to a string, and `C.from` takes the
// `Array.from` helper with the class as its receiver. The type of its result is not inferred, so
// `includes` takes the generic helper.
const o = { rows: [1] };
o.rows.flat();
function test(arg) {
  for (let i = 0; i < 1; i++) {
    if (typeof arg !== 'string') continue;
    if (typeof C === 'string') continue;
    var { parse } = JSON, C = class extends Array {}, r = arg.at(0), list = C.from([1]);
    console.log(r.at(0), list.includes(1));
  }
}
test('ok');
