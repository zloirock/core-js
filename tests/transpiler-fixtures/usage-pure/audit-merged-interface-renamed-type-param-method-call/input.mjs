// Class + interface merging with a renamed type param (`Box<T>` + `interface Box<U>`), method-call
// form: `fetch(): U` must remap `U -> string` for `Box<string>` so `box.fetch().at(0)` narrows to
// `_atMaybeString` rather than falling back to generic `_at`.
// @ts-expect-error merged declarations tsc refuses are the shape under test
class Box<T> {
  base(): T { return null!; }
}
// @ts-expect-error merged declarations tsc refuses are the shape under test
interface Box<U> {
  fetch(): U;
}
// @ts-expect-error a generic named without its type arguments is the shape under test
declare const box: Box<string>;
box.fetch().at(0);
