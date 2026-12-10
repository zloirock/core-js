// A getter exposed on a class through a merged interface resolves to its return type on access.
// Declaring the paired setter BEFORE the getter verifies that write-only setters are skipped
// instead of shadowing the getter (`c.items` -> `_atMaybeArray`, `c.label` -> `_includesMaybeString`).
class C {
  foo() {}
}
interface C {
  set items(v: number[]);
  get items(): number[];
  get label(): string;
}
const c = new C();
export const a = c.items.at(0);
export const b = c.label.includes("x");
