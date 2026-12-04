// The non-iterable object under k cannot supply an array element. Shifted, truncated and overwritten arrays
// keep the Math static dependencies of the destructured slots in usage-global.
const keyedObject = { k: { 0: Math } };
const { k: [{ expm1: notIterable }] } = keyedObject;
use(notIterable);
const shifted = { k: [Math] };
shifted.k.unshift(other);
const { k: [{ log1p: afterShift }] } = shifted;
use(afterShift);
const truncated = [Math];
truncated.length = 0;
const [{ fround: afterTruncate }] = truncated;
use(afterTruncate);
const written = { k: [Math] };
written.k[0] = other;
const { k: [{ clz32: afterWrite }] } = written;
use(afterWrite);
