import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.values";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.values";
// Read the receiver once, after the prefix and only on the taken
// branch. Its argument still needs the Array.from polyfill.
export function read(flag, getBox, items) {
  let at, x;
  flag && (before(), {
    values: {
      data: {
        at
      } = []
    } = {},
    x
  } = getBox(Array.from(items)), after(), 0);
  return [at, x];
}