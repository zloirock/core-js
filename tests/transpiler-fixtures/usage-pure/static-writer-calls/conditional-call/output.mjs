import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// The original function returns Object; its own call method can return a receiver with a different groupBy.
function f() {
  return Object;
}
function hook() {
  return {
    groupBy() {
      return 84;
    }
  };
}
if (flag) f.call = hook;
const result = f.call(null);
export const groups = _Object$groupBy.call.call(result === Object ? _Object$groupBy : result.groupBy, result, 'a', String);