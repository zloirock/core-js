// A `for-of` head destructure collects statics from every element of a multi-element literal:
// non-global elements sit first in mixed literals so an index-0-only scan would miss the statics.
for (const { Array: { fromAsync } } of [globalThis, self]) fromAsync([1]);
for (const { Object: { fromEntries } } of [{ Object: { fromEntries: null } }, globalThis]) fromEntries([]);
for (const { of: viaMixed } of [{ of: null }, Array]) viaMixed(1);
