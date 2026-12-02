import _Object$groupBy from "@core-js/pure/actual/object/group-by";
import _Reflect$setPrototypeOf from "@core-js/pure/actual/reflect/set-prototype-of";
var _ref;
// The inherited getter supplies the invoker and its returned function receives f as this.
function f() {
  return Object;
}
const proto = {
  get call() {
    return function () {
      const owner = this;
      return {
        groupBy() {
          return owner === f ? 86 : 0;
        }
      };
    };
  }
};
_Reflect$setPrototypeOf(f, proto);
export const result = (_ref = f.call(null), _ref === Object ? _Object$groupBy('a', String) : _ref.groupBy('a', String));