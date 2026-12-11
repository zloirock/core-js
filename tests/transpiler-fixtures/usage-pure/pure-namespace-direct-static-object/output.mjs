import _Object$assign from "@core-js/pure/actual/object/assign";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// Statics-only `object` pure namespace entry maps back to `Object` with multiple
// polyfilled methods (`assign`, `fromEntries`) confirming cross-method isolation.
// `@core-js/pure/actual/object` exports a namespace object, not a constructor.
import MyObject from '@core-js/pure/actual/object';
export function merge(target, source) {
  return _Object$assign(target, source);
}
export function rebuild(entries) {
  return _Object$fromEntries(entries);
}