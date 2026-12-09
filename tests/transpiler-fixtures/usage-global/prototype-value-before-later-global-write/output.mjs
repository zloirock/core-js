import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
// In usage-global, the file-wide mutation summary sees the later `globalThis.Object` write and
// widens `.at` conservatively (`es.array.at` + `es.string.at`); the pure twin keeps the own property.
const proto = {
  at: 13
};
export const result = Object.create(proto).at;
if (flag) globalThis.Object = other;