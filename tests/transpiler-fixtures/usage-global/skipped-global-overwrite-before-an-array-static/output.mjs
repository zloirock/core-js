import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The wrapper writes into a fresh object. Array.from still needs
// its polyfill on the original constructor.
function install(root, enabled) {
  Object.assign(enabled ? root : {}, {
    Array: {
      from: () => [99]
    }
  });
}
install(globalThis, false);
export const r = Array.from([7]);