import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.self";
// A `for-of` head destructure collects statics from every element of a multi-element literal:
// non-global elements sit first in mixed literals so an index-0-only scan would miss the statics.
for (const {
  Array: {
    fromAsync
  }
} of [globalThis, self]) fromAsync([1]);
for (const {
  Object: {
    fromEntries
  }
} of [{
  Object: {
    fromEntries: null
  }
}, globalThis]) fromEntries([]);
for (const {
  of: viaMixed
} of [{
  of: null
}, Array]) viaMixed(1);