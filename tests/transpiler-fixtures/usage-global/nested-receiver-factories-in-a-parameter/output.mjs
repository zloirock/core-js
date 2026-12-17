import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
// Extracting the parameter cannot serve both nested receiver choices.
// Leave the pattern in place so the caller can still supply its receiver.
export function read({
  outer: {
    data: {
      find
    } = load(1)
  } = load(2)
}) {
  return find;
}