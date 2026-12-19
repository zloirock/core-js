import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
// In usage-global, the file-wide mutation summary sees the later `globalThis.Array` write and
// widens `.at(-1)` conservatively (`es.array.at` + `es.string.at`); the pure twin keeps array narrowing.
const {
  from
} = Array;
export const result = from(input).at(-1);
if (flag) globalThis.Array = other;