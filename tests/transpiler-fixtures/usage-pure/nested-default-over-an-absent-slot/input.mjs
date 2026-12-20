// A nested pattern level default is the receiver alone where the init literal provably leaves the
// slot undefined - an absent key, a slot past an array end, or a `void` one - so only the default
// family is owed. A pristine inherited function keeps its inner default dead (`includes` stays raw);
// a spread can still supply either family (`entries` dispatches generically).
function list() { return [1, 2]; }
const { A: { at } = list() } = {};
const [{ map } = list()] = [];
const { A: { filter } = list() } = { A: void 0 };
const { A: { find } = list() } = { A: source };
const { toString: { includes } = list() } = {};
const { A: { entries } = list() } = { ...rest };
use(at, map, filter, find, includes, entries);
