import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.values";
import "core-js/modules/es.global-this";
import "core-js/modules/web.dom-collections.values";
// A write through an unknown key can replace Object itself.
// Comparing the captured constructor to the live global cannot rule that out.
export function read(key, pick) {
  globalThis[key] = {
    values() {
      return [99];
    }
  };
  let g = {
    Object: {
      values() {
        return [42];
      }
    }
  };
  try {
    if (pick) g = globalThis;
  } catch {}
  const target = {};
  ({
    Object: {
      values: target.fn
    }
  } = g);
  return target.fn({
    x: 7
  });
}