import "core-js/modules/es.object.keys";
import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
// In usage-global, the file-wide mutation summary sees the later `globalThis.Object` write and
// widens `.at(-1)` conservatively (`es.array.at` + `es.string.at`); the pure twin keeps array narrowing.
export const result = Object.keys(input).at(-1);
if (flag) globalThis.Object = other;