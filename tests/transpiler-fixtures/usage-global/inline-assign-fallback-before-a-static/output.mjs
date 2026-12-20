import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The selected method can overwrite the global even without a local alias.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
(Object.assign || copy)(globalThis, {
  Array: {
    from: () => 'user'
  }
});
let O;
try {
  ({
    Array: O
  } = globalThis);
} finally {/* empty */}
export const r = O.from([7]);