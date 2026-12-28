import _Array$from from "@core-js/pure/actual/array/from";
// The constructor makes an optional call through `new.target` of a static the class does not define,
// and a generator's parameter cannot move into its body. The instance itself is not handed out, so the
// visible argument is still mirrored with the `Array.from` helper.
class C {
  constructor() {
    new.target.count?.();
  }
  static *list({
    from
  }) {
    yield from([1]);
  }
}
new C();
export const lists = [...C.list({
  from: _Array$from
})];