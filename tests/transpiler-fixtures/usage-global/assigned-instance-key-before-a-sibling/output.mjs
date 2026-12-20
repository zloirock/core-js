import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.values";
import "core-js/modules/es.string.at";
import "core-js/modules/web.dom-collections.values";
// The first read supplies the nested receiver. A queued rewrite of
// the same property must not erase the method or the following read.
export function read(box) {
  let at, a, x;
  ({
    values: {
      a,
      data: {
        at
      } = []
    } = {},
    x
  } = box);
  return [at, a, x];
}