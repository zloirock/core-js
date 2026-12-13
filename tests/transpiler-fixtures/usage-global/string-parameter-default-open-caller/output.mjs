import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// String parameter defaults on open callers still accept non-string arguments.
// Global injects both array and string modules; pure uses generic instance dispatch.
export function plain({
  at
} = 'abc') {
  return at;
}
export function nested({
  row: {
    includes
  }
} = {
  row: 'abc'
}) {
  return includes;
}