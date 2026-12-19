import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/web.self";
// Two optional proxy-global static calls in one array literal each inject their own polyfill (`Array.of`, `Object.fromEntries`).
export const twoClaimsOneStatement = [globalThis.window?.self.Array.of(1), globalThis.window?.self.Object.fromEntries([])];