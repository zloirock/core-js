import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.values";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/web.dom-collections.values";
// The global branch needs Object.values to exist before reading at.
// The other branch extracts at from an array.
export function read(flag) {
  let g = {
    Object: {
      values: [10, 20]
    }
  };
  try {
    if (flag) g = globalThis;
  } catch {}
  const {
    Object: {
      values: {
        at
      }
    }
  } = g;
  return flag ? typeof at : at.call([10, 20], -1);
}