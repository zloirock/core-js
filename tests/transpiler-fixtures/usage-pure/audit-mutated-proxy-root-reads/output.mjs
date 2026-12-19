import _Set from "@core-js/pure/actual/set";
// a bare write of a PROXY-GLOBAL name (`window = fake`, `self++`) replaces the container the
// proxy machinery navigates: the name DEOPTS - reads through it stop folding to pristine
// statics and stay verbatim on the live binding. an alias captured before the write still holds
// the original realm and folds, while one captured after the write stays raw.
// value-globals are non-writable and never record. the pristine-control twin lives in the
// standard proxy-fold fixtures
const before = window;
window = fake;
use(_Set.union(other));
use(window.Promise.resolve(1));
self++;
use(self.Map.groupBy(items, tag));
const after = window;
use(after.Set.intersection(other));
const {
  WeakMap: W
} = window;
use(new W());
class K extends window.Iterator {}
use(K.range(0, 2));
NaN++;
use(NaN);