import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.number.max-safe-integer";
import "core-js/modules/es.regexp.to-string";
import "core-js/modules/es.string.at";
// In usage-global, the file-wide mutation summary sees the later `globalThis.Number` write and
// widens `.toString().at(-1)` conservatively; the pure twin keeps primitive string narrowing.
export const result = Number.MAX_SAFE_INTEGER.toString().at(-1);
if (flag) globalThis.Number = other;