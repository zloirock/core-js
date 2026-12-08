// Exported classes with annotated fields and wrapped nullish placeholder initializers
// (`(null as any)` and `(null)`): `this.x` / `this.y` bail out because external subclasses can
// shadow the fields, so `.at(0)` and `.includes('a')` stay on generic `instance/*` helpers.
export class A {
  x: number[] = (null as any);
  at() { return this.x.at(0); }
}
export class B {
  y: string[] = (null);
  includes() { return this.y.includes('a'); }
}
