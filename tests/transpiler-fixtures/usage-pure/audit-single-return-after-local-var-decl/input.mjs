// Unrelated `var` / `let` / `const` declarations permit single-return resolution (`(..., _Array$from)`),
// whereas `function` and `class` declarations bail to a runtime identity guard (`_ref === Array ? ...`).
export const kinds = [
  (() => { var local = 1; return Array; })().from([1]),
  (() => { let local = 1; return Array; })().from([2]),
  (() => { const local = 1; return Array; })().from([3]),
  (() => { function local() {} return Array; })().from([4]),
  (() => { class Local {} return Array; })().from([5]),
];
