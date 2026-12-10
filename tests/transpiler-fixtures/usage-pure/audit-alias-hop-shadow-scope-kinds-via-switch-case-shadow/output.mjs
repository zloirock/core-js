import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// A `let` declaration directly in a `switch` lexical scope (no nested block) shadows `switchRoot`,
// while `switchLink` still resolves to the outer `Object` binding (`_Object$groupBy`).
const switchRoot = Object;
const switchLink = switchRoot;
export function viaSwitchCaseShadow(x) {
  switch (x) {
    case 1:
      let switchRoot = {};
      const groupBy = _Object$groupBy;
      return groupBy([], v => v);
  }
}