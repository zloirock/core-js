import "core-js/modules/es.error.cause";
import "core-js/modules/es.error.is-error";
// The visible callers hand two different constructors to a static method whose callers this
// file cannot count. Both name `isError`: the `Error.isError` module is added, with the module
// that completes the error constructors.
import Base from './base.mjs';
class C extends Base {
  static check({
    isError
  }, value) {
    return isError(value);
  }
}
new C();
export const checks = [C.check(TypeError, 1), C.check(Error, 2)];