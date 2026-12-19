import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$all from "@core-js/pure/actual/promise/all";
// The selected alias can hold an absent self. Reject that value
// before evaluating the nested key, even inside an array.
const g = flag ? _globalThis : self;
const [_ref] = [g],
  all = ({} = _ref, effect(), _Promise$all),
  {
    Promise: _unused,
    ...rest
  } = _ref;
use(all, rest);