// `import Def, { default as Alt } from '@core-js/pure/actual/promise/constructor'` binds the
// constructor under two local names. Both classes must resolve `super.try` to `_Promise$try`
// (with a constructor-only import, losing recognition on either alias leaves `super.try` native).
import Def, { default as Alt } from '@core-js/pure/actual/promise/constructor';
class C1 extends Def {
  static any() { return super.try(() => 1); }
}
class C2 extends Alt {
  static any() { return super.try(() => 2); }
}
globalThis.__r = [C1.any(), C2.any()];
