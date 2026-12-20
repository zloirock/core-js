import _Map from "@core-js/pure/actual/map/constructor";
// Instance-method access via `super.get` (no call): `extends Map` rewrites to `extends _Map`
// while `super.get` remains verbatim.
class C extends _Map {
  m() {
    return super.get;
  }
}