import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Exported classes with annotated fields and wrapped nullish placeholder initializers
// (`(null as any)` and `(null)`): `this.x` / `this.y` bail out because external subclasses can
// shadow the fields, so `.at(0)` and `.includes('a')` stay on generic `instance/*` helpers.
export class A {
  x: number[] = null as any;
  at() {
    var _ref;
    return _at(_ref = this.x).call(_ref, 0);
  }
}
export class B {
  y: string[] = null;
  includes() {
    var _ref2;
    return _includes(_ref2 = this.y).call(_ref2, 'a');
  }
}