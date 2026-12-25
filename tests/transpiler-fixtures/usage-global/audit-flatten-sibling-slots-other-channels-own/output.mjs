import "<CWD>/packages/core-js/modules/es.object.assign.js";
import "<CWD>/packages/core-js/modules/es.object.entries.js";
import "<CWD>/packages/core-js/modules/es.object.freeze.js";
import "<CWD>/packages/core-js/modules/es.object.from-entries.js";
import "<CWD>/packages/core-js/modules/es.object.has-own.js";
import "<CWD>/packages/core-js/modules/es.object.keys.js";
import "<CWD>/packages/core-js/modules/es.object.to-string.js";
import "<CWD>/packages/core-js/modules/es.object.values.js";
import "<CWD>/packages/core-js/modules/es.reflect.own-keys.js";
import "<CWD>/packages/core-js/modules/es.error.cause.js";
import "<CWD>/packages/core-js/modules/es.aggregate-error.constructor.js";
import "<CWD>/packages/core-js/modules/es.promise.constructor.js";
import "<CWD>/packages/core-js/modules/es.promise.catch.js";
import "<CWD>/packages/core-js/modules/es.promise.finally.js";
import "<CWD>/packages/core-js/modules/es.promise.reject.js";
import "<CWD>/packages/core-js/modules/es.promise.resolve.js";
import "<CWD>/packages/core-js/modules/es.promise.all.js";
import "<CWD>/packages/core-js/modules/es.promise.all-settled.js";
import "<CWD>/packages/core-js/modules/es.promise.any.js";
import "<CWD>/packages/core-js/modules/es.promise.race.js";
import "<CWD>/packages/core-js/modules/es.promise.try.js";
import "<CWD>/packages/core-js/modules/es.promise.with-resolvers.js";
import "<CWD>/packages/core-js/modules/es.array.iterator.js";
import "<CWD>/packages/core-js/modules/es.array.from.js";
import "<CWD>/packages/core-js/modules/es.array.of.js";
import "<CWD>/packages/core-js/modules/es.array.sort.js";
import "<CWD>/packages/core-js/modules/es.global-this.js";
import "<CWD>/packages/core-js/modules/es.map.constructor.js";
import "<CWD>/packages/core-js/modules/es.map.species.js";
import "<CWD>/packages/core-js/modules/es.map.get-or-insert.js";
import "<CWD>/packages/core-js/modules/es.map.get-or-insert-computed.js";
import "<CWD>/packages/core-js/modules/es.number.constructor.js";
import "<CWD>/packages/core-js/modules/es.number.is-finite.js";
import "<CWD>/packages/core-js/modules/es.number.is-integer.js";
import "<CWD>/packages/core-js/modules/es.set.constructor.js";
import "<CWD>/packages/core-js/modules/es.set.species.js";
import "<CWD>/packages/core-js/modules/es.set.difference.js";
import "<CWD>/packages/core-js/modules/es.set.intersection.js";
import "<CWD>/packages/core-js/modules/es.set.is-disjoint-from.js";
import "<CWD>/packages/core-js/modules/es.set.is-subset-of.js";
import "<CWD>/packages/core-js/modules/es.set.is-superset-of.js";
import "<CWD>/packages/core-js/modules/es.set.symmetric-difference.js";
import "<CWD>/packages/core-js/modules/es.set.union.js";
import "<CWD>/packages/core-js/modules/es.string.from-code-point.js";
import "<CWD>/packages/core-js/modules/es.string.iterator.js";
import "<CWD>/packages/core-js/modules/es.string.to-well-formed.js";
import "<CWD>/packages/core-js/modules/es.weak-map.constructor.js";
import "<CWD>/packages/core-js/modules/es.weak-map.get-or-insert.js";
import "<CWD>/packages/core-js/modules/es.weak-map.get-or-insert-computed.js";
import "<CWD>/packages/core-js/modules/es.weak-set.constructor.js";
import "<CWD>/packages/core-js/modules/esnext.promise.all-keyed.js";
import "<CWD>/packages/core-js/modules/esnext.promise.all-settled-keyed.js";
import "<CWD>/packages/core-js/modules/web.dom-exception.constructor.js";
import "<CWD>/packages/core-js/modules/web.dom-exception.to-string-tag.js";
import "<CWD>/packages/core-js/modules/web.dom-collections.iterator.js";
import "<CWD>/packages/core-js/modules/web.url.constructor.js";
import "<CWD>/packages/core-js/modules/web.url.can-parse.js";
import "<CWD>/packages/core-js/modules/web.url.parse.js";
import "<CWD>/packages/core-js/modules/web.url-search-params.constructor.js";
// Sibling-slot proxy substitution skips slots owned wholesale by another channel (`in`, destructure
// init/right, and IIFE param-pattern args in call, optional call, and `new`). Each channel uses a
// distinct constructor family so losing any one channel drops its modules.
const {
    Array: {
      of
    }
  } = globalThis,
  hasMap = 'Map' in globalThis;
const {
    Object: {
      entries
    }
  } = globalThis,
  fnArg = function ({
    Promise
  }) {
    return Promise;
  }(globalThis);
const {
    Object: {
      assign
    }
  } = globalThis,
  arrowArg = (({
    WeakMap
  }) => WeakMap)(globalThis);
const {
    Object: {
      hasOwn
    }
  } = globalThis,
  secondArg = function (a, {
    Set
  }) {
    return Set;
  }(1, globalThis);
const {
    Object: {
      keys
    }
  } = globalThis,
  optionalArg = function ({
    WeakSet
  }) {
    return WeakSet;
  }?.(globalThis);
const {
    Object: {
      freeze
    }
  } = globalThis,
  constructedArg = new function ({
    URL
  }) {
    this.u = URL;
  }(globalThis);
const {
    Number: {
      isInteger
    }
  } = globalThis,
  nested = () => {
    const NAME = 'DOMException';
    return globalThis[NAME];
  };

// Negatives: plain sibling read, static off known ctor, and non-pattern IIFE param keep substitution.
const {
    Array: {
      from
    }
  } = globalThis,
  plain = globalThis;
const {
    Object: {
      values
    }
  } = globalThis,
  staticOff = globalThis.Object.fromEntries([]);
const {
    Number: {
      isFinite
    }
  } = globalThis,
  plainArg = function (g) {
    return g;
  }(globalThis);
export { of, hasMap, entries, fnArg, assign, arrowArg, hasOwn, secondArg, isInteger, nested };
export { keys, optionalArg, freeze, constructedArg };
export { from, plain, values, staticOff, isFinite, plainArg };