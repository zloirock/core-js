import _Map from "@core-js/pure/actual/map/constructor";
// Self-referencing loop reassignment (`parent = parent && (parent.a || parent.b)`) terminates
// cleanly; in pure, the `while` test always executes before `parent.groupBy`, so `parent.groupBy`
// stays native and only `let parent = _Map` rewrites (usage-global still injects `es.map.group-by`).
let parent = _Map;
while (parent = parent && (parent.assignedSlot || parent.parentNode || parent.host)) {
  if (parent.done) break;
}
parent.groupBy([], x => x);