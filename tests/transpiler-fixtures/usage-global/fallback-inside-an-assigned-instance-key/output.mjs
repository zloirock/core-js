import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.values";
import "core-js/modules/es.string.at";
import "core-js/modules/web.dom-collections.values";
// The outer values read must leave the inner fallback in control
// of the receiver. The supplied data can be a string or an array.
export function read(box) {
  let at;
  ({
    values: {
      data: {
        at
      } = []
    } = {}
  } = box);
  return at;
}