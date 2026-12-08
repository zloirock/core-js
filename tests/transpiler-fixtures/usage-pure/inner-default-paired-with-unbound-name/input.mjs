// Unbound supplied values keep ordinary pattern defaults (triggered on `undefined`, without a
// runtime identity guard against the built-in); fallback statics are stubbed and `[Number]` stays native.
function use() {/* empty */}
const [{ groupBy } = Map] = [UserMaps];
for (const [{ fromAsync } = Array] of [[UserArrays]]) use(fromAsync);
(({ fromEntries } = Object) => use(fromEntries))(UserObjects);
const { k: { of } = Array } = { k: UserLists };
const [{ isInteger } = {}] = [Number];
use(groupBy, of, isInteger);
