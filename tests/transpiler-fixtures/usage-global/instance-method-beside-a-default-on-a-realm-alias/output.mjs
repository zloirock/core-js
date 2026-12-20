import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.values";
import "core-js/modules/es.global-this";
import "core-js/modules/web.dom-collections.values";
// The global branch needs a callable Object.values alongside the default.
// The array branch needs the iterator method instead.
export function read(flag) {
  let g = {
    Object: [10, 20]
  };
  try {
    if (flag) g = globalThis;
  } catch {}
  const {
    Object: {
      values,
      extra = 1
    }
  } = g;
  return flag ? [typeof values, extra] : [values.call([10, 20]).next().value, extra];
}