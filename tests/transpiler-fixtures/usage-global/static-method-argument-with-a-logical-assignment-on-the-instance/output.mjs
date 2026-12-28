import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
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
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The constructor reads a computed key of the instance through `??=`, and the key can spell
// `constructor`: the class reaches its own static method there with another argument than the
// visible call passes. `Array.from` and `Iterator.from` both get their modules, next to the
// modules the `Iterator` reference itself brings.
let reader;
class C {
  constructor(key) {
    const Target = this[key] ??= Array;
    reader = Target.read(false);
  }
  static read(fromArray) {
    return (fromArray ? Array : Iterator).from([1]);
  }
}
new C('constructor');
export const first = C.read(true);
export const rest = reader;