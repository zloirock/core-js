// Once-per-entry `for`-init sees only `kInit = "fromEntries"` (`es.object.from-entries`),
// without leaking the update clause's `kInit = "groupBy"` (`es.object.group-by` stays absent).
export function inForInit(n) {
  let kInit = "fromEntries";
  for (let acc = Object[kInit]([["a", 1]]); n--; kInit = "groupBy") { acc = acc; }
}
