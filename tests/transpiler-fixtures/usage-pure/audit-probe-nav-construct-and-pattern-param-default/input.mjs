// Function parameter destructuring default over a probed nav with an optional `.at(0)` wraps the
// guard and memoized `_at` inside an arrow IIFE in the default slot.
globalThis.ctorBox = {
  list: ['ab', 'cd'],
};
function withParamDefault({ missParam = globalThis.window?.self.ctorBox.list?.at(0) } = {}) {
  return missParam;
}
export const paramDefault = withParamDefault();
