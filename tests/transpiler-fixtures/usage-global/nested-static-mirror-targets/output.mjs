import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.has-own";
import "core-js/modules/es.object.is";
import "core-js/modules/es.object.keys";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.string.pad-end";
import "core-js/modules/es.string.pad-start";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.push";
import "core-js/modules/es.function.name";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.ends-with";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.starts-with";
import "core-js/modules/web.dom-collections.iterator";
// Nested and member static targets retain their original assignment syntax.
// Distinct statics and distinct computed-key methods keep every read and key call observable.
const events = [];
const box = {};
let from, of, assign, bind;
let defaults = 0;
({
  Array: {
    [(events.push('first'), 'from')]: from
  },
  Object: {
    keys: {
      [(events.push('x'.at(0)), 'bind')]: bind
    }
  }
} = globalThis);
({
  Array: {
    [(events.push('second'), 'of')]: of
  },
  Object: {
    values: box[events.push('y'.startsWith('y')), 'value']
  }
} = globalThis);
({
  Object: {
    [(events.push('third'), 'assign')]: assign
  },
  Object: {
    entries: box[events.push('z'.endsWith('z')), 'value'] = (defaults++, null)
  }
} = globalThis);
export const result = [from([7])[0], of(7)[0], assign({}, {}), typeof bind, typeof box.value, defaults, events];
function observe() {
  try {
    events.push(typeof boundHasOwn);
  } catch (error) {
    events.push(error.name);
  }
}
const {
  Object: {
    [(events.push('binding'), observe(), 'hasOwn')]: boundHasOwn
  },
  Object: {
    fromEntries: {
      [(events.push('a'.padStart(2)), 'bind')]: boundBind
    }
  }
} = globalThis;
function read({
  Object: {
    [(events.push('parameter'), 'is')]: method
  },
  Object: {
    groupBy: {
      [(events.push('b'.padEnd(2)), 'bind')]: bound
    }
  }
} = globalThis) {
  return [method(1, 1), typeof bound];
}
export const bindings = [boundHasOwn({}, 'a'), typeof boundBind, read()];