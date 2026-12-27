import _Error$isError from "@core-js/pure/actual/error/is-error";
import _TypeError$isError from "@core-js/pure/actual/type-error/is-error";
// The visible callers hand two different constructors to a static method whose callers this
// file cannot count, so one identity check cannot serve both. Each visible argument is mirrored
// with its own `isError` helper instead. Known limit: a replacement of `check` the ancestor
// installs gets the mirror in place of the constructor, and a call from the ancestor that passes
// a constructor needs a native `isError`.
import Base from './base.mjs';
class C extends Base {
  static check({
    isError
  }, value) {
    return isError(value);
  }
}
new C();
export const checks = [C.check({
  isError: _TypeError$isError
}, 1), C.check({
  isError: _Error$isError
}, 2)];