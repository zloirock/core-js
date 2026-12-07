import "core-js/modules/es.object.freeze";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
import "core-js/modules/es.string.at";
// A missing array selects the string fallback, so either receiver can reach at.
export function first(values) {
  const items = values ? [1, 2] : null;
  const copy = items?.slice();
  Object.freeze(copy);
  return (copy ?? 'abc').at(0);
}