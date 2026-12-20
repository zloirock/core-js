// Instance-method access via `super.get` (no call): `extends Map` rewrites to `extends _Map`
// while `super.get` remains verbatim.
class C extends Map { m() { return super.get; } }
