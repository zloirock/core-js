import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/web.dom-exception.constructor";
import "core-js/modules/web.dom-exception.to-string-tag";
import "core-js/modules/web.atob";
// In usage-global, the file-wide mutation summary sees the later `globalThis.atob` write and
// widens `.at(-1)` conservatively (`es.array.at` + `es.string.at`); the pure twin keeps string narrowing.
export const result = atob(input).at(-1);
if (flag) globalThis.atob = other;