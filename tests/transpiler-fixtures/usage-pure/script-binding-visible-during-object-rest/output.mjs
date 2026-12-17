var _Array$from = require("@core-js/pure/actual/array/from");
var _globalThis = require("@core-js/pure/actual/global-this");
// A getter on window can observe this classic script's binding while rest is copied.
const _ref = _globalThis.window,
  from = ({} = _ref, watch(), _Array$from),
  {
    "Array": {},
    ...rest
  } = _ref;
record(from([7]), rest.after);