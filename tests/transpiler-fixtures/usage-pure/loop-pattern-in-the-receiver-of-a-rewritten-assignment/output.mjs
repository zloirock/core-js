import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _includes from "@core-js/pure/actual/instance/includes";
// A loop head destructures a method off the elements of an outer binding, inside the receiver
// of an assignment pattern that is rewritten into a helper call. The statement is replaced
// while its receiver is still being walked: the head is relocated once, `includes` of an
// unknown element takes the generic helper and the build does not fail.
export function iteratorOf(list) {
  let method;
  method = _getIteratorMethod(pick(() => {
    for (const _ref of list) {
      const includes = _includes(_ref);
      use(includes);
    }
  }).Array);
  return method;
}