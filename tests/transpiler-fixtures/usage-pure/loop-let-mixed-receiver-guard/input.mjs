// Heterogeneous literal elements need a guard around the nested static extraction.
// A custom property is retained and a null receiver still throws on its own iteration.
for (let { w: { of } } of [{ w: Array }, { w: { of: custom } }, { w: null }]) {
  use(of(7), () => of(8));
}
