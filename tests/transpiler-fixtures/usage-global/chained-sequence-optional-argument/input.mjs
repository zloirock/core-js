// Chained optional sequence receiver (`.flat()`) and argument (`.toReversed()`) each inject
// their own distinct module alongside `concat`, `globalThis`, and `self`.
const nr = () => globalThis;
export const r = (
  (nr().window?.self.probeGen.arr, nr().window?.self.probeGen.arr)?.flat()
    .concat((nr().window?.self.probeGen.arr, nr().window?.self.probeGen.arr)?.toReversed() ?? [])
);
use(r);
