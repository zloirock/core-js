import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.error.cause";
import "core-js/modules/es.aggregate-error.constructor";
import "core-js/modules/es.aggregate-error.cause";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.chunks";
import "core-js/modules/es.iterator.dispose";
import "core-js/modules/es.iterator.drop";
import "core-js/modules/es.iterator.every";
import "core-js/modules/es.iterator.filter";
import "core-js/modules/es.iterator.find";
import "core-js/modules/es.iterator.flat-map";
import "core-js/modules/es.iterator.for-each";
import "core-js/modules/es.iterator.from";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.iterator.join";
import "core-js/modules/es.iterator.map";
import "core-js/modules/es.iterator.reduce";
import "core-js/modules/es.iterator.some";
import "core-js/modules/es.iterator.take";
import "core-js/modules/es.iterator.to-array";
import "core-js/modules/es.iterator.windows";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.to-well-formed";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.url.constructor";
import "core-js/modules/web.url-search-params.constructor";
// Usage-global parity for constructor values stored in class/object members: bare constructor
// values load their bundles and `new B().from([1])` loads `es.iterator.from` through the constructor
// return, while unfollowed `this`/`super`/instance routes skip their statics (`groupBy`, `withResolvers`, `for`, `isError`, `canParse`).
class A {
  map = Map;
  get promise() {
    return Promise;
  }
}
class B {
  constructor() {
    return Iterator;
  }
}
class C {
  static symbol = Symbol;
  static run() {
    return this.symbol.for('c');
  }
}
class E {
  static error = AggregateError;
}
class F extends E {
  static run() {
    return super.error.isError(null);
  }
}
const box = {
  url: URL,
  run() {
    return this.url.canParse('a:b');
  }
};
export const grouped = new A().map.groupBy([1], x => x);
export const resolvers = new A().promise.withResolvers();
export const iterated = new B().from([1]);
export const key = C.run();
export const isError = F.run();
export const parses = box.run();