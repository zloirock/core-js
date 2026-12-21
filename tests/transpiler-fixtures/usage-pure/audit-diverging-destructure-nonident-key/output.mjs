import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// Quoted siblings retain native reads in the mirrored realm branch; supplied objects stay native.
// Resolved computed strings use the same literal keys. A numeric key needs a separate read.
const {
  Array: {
    from
  },
  "with-dash": w
} = c ? {
  Array: {
    from: _Array$from
  },
  get "with-dash"() {
    return _globalThis["with-dash"];
  }
} : userObj;
export const r = from([1]);
export const r2 = w;

// A computed key resolving to a quoted name mirrors the same branch.
const dash = "a-b";
const {
  Map: {
    groupBy
  },
  [dash]: v
} = c2 ? {
  Map: {
    groupBy: _Map$groupBy
  },
  get "a-b"() {
    return _globalThis["a-b"];
  }
} : otherObj;
export const r3 = groupBy;
export const r4 = v;

// Keep the numeric sibling native and guard of by the selected Array identity.
const _ref2 = c3 ? _globalThis : thirdObj,
  {
    Array: _ref
  } = _ref2,
  of = _ref === Array ? _Array$of : _ref.of,
  {
    0: zero
  } = _ref2;
export const r5 = of;
export const r6 = zero;