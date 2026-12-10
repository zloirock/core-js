// A nested pattern over an undecided selection of containers guards the slot in declared and
// assigned hosts (while an arm whose constructor lacks the static stays native, and passing an
// undecided selection to a parameter keeps the parameter pattern native). An arm that is no
// container remains the raw branch of the guard.
const { C: { groupBy } } = flag ? { C: Object } : { C: Map };
export const declared = () => groupBy([1], x => x);
let from;
({ C: { from } } = flag ? { C: Array } : { C: Iterator });
export const assigned = () => from([1]);
function read({ C: { of } }) { return of; }
export const passed = () => read(flag ? { C: (log(), Array) } : { C: Array });
const { C: { try: attempt } } = flag ? { C: Promise } : { C: Object };
export const ownless = () => attempt(() => 1);
const { C: { fromEntries } } = flag ? { C: Object } : user;
export const notContainer = () => fromEntries([]);
