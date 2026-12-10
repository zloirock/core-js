// A const constructor alias inside a `for-of` array literal `[Ctor]`: value resolution follows
// `Ctor` to `Object` and mirrors the element inline as `{ fromEntries: _Object$fromEntries }`.
const seen = [];
const Ctor = Object;
for (const { fromEntries: viaAlias } of [Ctor]) {
  seen.push(typeof viaAlias);
}
export { seen };
