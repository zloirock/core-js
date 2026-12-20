import _at from "@core-js/pure/actual/instance/at";
// Outer guard `if (f.kind === 'a')` does not leak narrowing into an inner block where `f` is
// shadowed by a fresh union binding `Foo`, so `f.data.at(0)` stays generic `_at`.
type FooA = {
  kind: 'a';
  data: number[];
};
type FooB = {
  kind: 'b';
  data: string;
};
type Foo = FooA | FooB;
declare const f: Foo;
declare const other: Foo;
if (f.kind === 'a') {
  var _ref;
  const f: Foo = other;
  _at(_ref = f.data).call(_ref, 0);
}