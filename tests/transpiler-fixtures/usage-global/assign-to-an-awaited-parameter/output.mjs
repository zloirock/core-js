import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The installer can receive the global object through a promise.
async function install(root, lib) {
  Object.assign(await root, lib);
}
await install(globalThis, {
  Array: {
    from: () => 'user'
  }
});
let A;
try {
  ({
    Array: A
  } = globalThis);
} finally {/* empty */}
export const r = A.from([7]);