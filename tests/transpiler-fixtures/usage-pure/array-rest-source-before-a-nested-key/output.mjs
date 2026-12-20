import _Array$from from "@core-js/pure/actual/array/from";
// The key can replace window. Copy the rest from the object stored
// in the array before the key runs.
const [_ref] = [window],
  from = ({} = _ref, effect(), _Array$from),
  {
    Array: {},
    ...rest
  } = _ref;
use(from, rest);