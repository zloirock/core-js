import "core-js/modules/es.string.from-code-point";
// A nested container holding a closure-written base union resolves `super.fromCodePoint` to
// `es.string.from-code-point`.
let closureNs = {
  Base: Boolean
};
const set = () => {
  closureNs = {
    Base: String
  };
};
set();
const nested = {
  inner: closureNs
};
class OverNested extends nested.inner.Base {
  static go() {
    return super.fromCodePoint(65);
  }
}
export { OverNested };