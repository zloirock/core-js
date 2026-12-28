// A getter returns the instance and its value goes to an imported function, which can replace
// the static method. A mirrored argument would reach that replacement in place of `Array`, and the
// default of the next parameter reads `from` before the body could select it. The argument and the
// parameters stay as written and nothing is injected: unless `list` is replaced, the call needs a
// native `Array.from`.
import { install } from './install.mjs';
class C {
  get self() {
    return this;
  }
  static list({
    from
  }, items = from([1])) {
    return items;
  }
}
install(new C().self);
export const list = C.list(Array);