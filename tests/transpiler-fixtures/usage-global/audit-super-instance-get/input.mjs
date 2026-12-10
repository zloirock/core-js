// Instance-method property access via `super.at` (without calling it) injects `.at` polyfills.
class C extends Array { m() { return super.at; } }
