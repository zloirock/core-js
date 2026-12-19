// `x: RegExp` narrows `x` to RegExp so `.flags` emits `es.regexp.flags` while `.at(0)` stays unpolyfilled.
function foo(x: RegExp) {
  x.flags;
  // @ts-expect-error RegExp has no .at; losing narrowing would emit array/string .at
  x.at(0);
}
