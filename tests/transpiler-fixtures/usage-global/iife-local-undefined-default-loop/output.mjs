import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A `for-of` loop writing `var undefined` does not prove an absent argument, so the default does not narrow.
export function loop(values) {
  for (var undefined of values) (({
    from
  } = Array) => from([4]))(undefined);
}