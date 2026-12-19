import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.self";
// Optional `[Symbol.iterator]` on a pure proxy chain-root call injects the iterator family
// alongside globalThis and self.
const pureRoot = (() => globalThis)()?.self[Symbol.iterator];
export { pureRoot };