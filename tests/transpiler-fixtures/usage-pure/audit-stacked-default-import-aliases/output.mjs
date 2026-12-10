import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$try from "@core-js/pure/actual/promise/try";
// `import Def, { default as Alt } from '@core-js/pure/actual/promise/constructor'` binds the
// constructor under two local names. Both classes must resolve `super.try` to `_Promise$try`
// (with a constructor-only import, losing recognition on either alias leaves `super.try` native).
import Def, { default as Alt } from '@core-js/pure/actual/promise/constructor';
class C1 extends Def {
  static any() {
    return _Promise$try.call(this, () => 1);
  }
}
class C2 extends Alt {
  static any() {
    return _Promise$try.call(this, () => 2);
  }
}
_globalThis.__r = [C1.any(), C2.any()];