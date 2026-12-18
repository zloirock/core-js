import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
// The argument can supply its own array. A conditional realm default
// must leave the instance method available on the supplied receiver.
let g = {
  Object: [1, 2]
};
try {
  if (flag) g = globalThis;
} catch {}
export function read({
  Object: {
    at
  }
} = g) {
  return at.call([1, 2], -1);
}