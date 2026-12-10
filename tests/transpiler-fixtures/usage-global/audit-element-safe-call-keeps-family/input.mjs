// Plain property reads, optional-chained safe calls, and copying methods preserve nested element
// array narrowing across disjoint multi-family methods (`includes`, `at`, `find`).
const measured = [[1], [2]];
use(measured.length, measured.custom);
export const viaPropertyReads = measured[0].includes(7);

const opted = [[1], [2]];
opted?.slice(0);
export const viaOptionalSafeCall = opted[0].at(3);

const copied = [[1], [2]];
use(copied.with(0, [9]));
export const viaCopyingMethod = copied[0].find(Boolean);
