import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _filterMaybeArray from "@core-js/pure/actual/array/instance/filter";
import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
import _entries from "@core-js/pure/actual/instance/entries";
// A nested pattern level default is the receiver alone where the init literal provably leaves the
// slot undefined - an absent key, a slot past an array end, or a `void` one - so only the default
// family is owed. A pristine inherited function keeps its inner default dead (`includes` stays raw);
// a spread can still supply either family (`entries` dispatches generically).
function list() {
  return [1, 2];
}
const {
  A: {
    at
  } = {
    at: _atMaybeArray(list())
  }
} = {};
const [{
  map
} = {
  map: _mapMaybeArray(list())
}] = [];
const {
  A: {
    filter
  } = {
    filter: _filterMaybeArray(list())
  }
} = {
  A: void 0
};
const {
  A: {
    find
  } = {
    find: _findMaybeArray(list())
  }
} = {
  A: source
};
const {
  toString: {
    includes
  } = list()
} = {};
const {
    A: _ref = list()
  } = {
    ...rest
  },
  entries = _entries(_ref);
use(at, map, filter, find, includes, entries);