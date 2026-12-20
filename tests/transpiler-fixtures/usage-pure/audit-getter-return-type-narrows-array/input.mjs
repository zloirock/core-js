// A getter (`kind: 'get'`) yields its declared return type (`number[]`) even when the body
// returns an untyped call `load()`, so instance calls on `new C().rows` narrow to `_includesMaybeArray`
// and `_atMaybeArray`.
declare function load(): any;
class C {
  get rows(): number[] { return load(); }
}
new C().rows.includes(1);
new C().rows.at(0);
