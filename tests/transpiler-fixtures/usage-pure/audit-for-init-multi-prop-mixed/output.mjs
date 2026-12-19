import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// `for`-loop init containing two independent destructuring declarators - a static property off
// `Array` and an instance property off `[0]` - each rewriting to its pure polyfill alias.
for (const from = _Array$from, at = _atMaybeArray([0]); false;) {
  from([at(0)]);
}