// Splitting the JSON pattern must leave a writable target. The selected owner may
// need the array values method or the Object static. The direct selection also
// needs a writable from slot, even when Array.from is missing.
const { parse } = JSON, g = flag ? globalThis : { Object: [3] }, C = g.Object;
C.values ??= fallback;
(flag ? globalThis : { Array: other }).Array.from ||= install;
