// Early `continue` on `typeof x === 'string'` excludes String, leaving only `es.array.at` for `x.at(0)`.
function foo(items) {
  for (const x of items) {
    if (typeof x === 'string') continue;
    x.at(0);
  }
}
