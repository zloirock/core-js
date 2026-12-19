import _Array$from from "@core-js/pure/actual/array/from";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _JSON$stringify from "@core-js/pure/actual/json/stringify";
import _Set from "@core-js/pure/actual/set/constructor";
// A for-head holding a consumed declarator beside one whose init has a side effect: only the
// declarators extraction introduces are registered on the scope, and bindings are read inside
// their own loop bodies.
let calls = 0;
function bump() {
  calls++;
  return JSON;
}
for (const {
    Array: {
      from
    }
  } = {
    Array: {
      from: _Array$from
    }
  }, parse = (bump(), _JSON$parse); flag;) {
  use(from, parse);
  break;
}
for (const {
    of
  } = _Set, stringify = (bump(), _JSON$stringify), z = 1; flag;) {
  use(of, stringify, z);
  break;
}
console.log(calls);