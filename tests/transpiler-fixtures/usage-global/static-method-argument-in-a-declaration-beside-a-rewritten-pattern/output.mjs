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
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.iterator.join";
import "core-js/modules/es.iterator.map";
import "core-js/modules/es.iterator.reduce";
import "core-js/modules/es.iterator.some";
import "core-js/modules/es.iterator.take";
import "core-js/modules/es.iterator.to-array";
import "core-js/modules/es.iterator.windows";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A static method with one visible caller sits in a declaration it shares with a static pattern.
// The caller passes `true`: the modules of `JSON.parse` and `Array.from` are added. Naming `Iterator`
// brings its constructor with the prototype methods, but not `Iterator.from`.
const {
    parse
  } = JSON,
  go = () => {
    const C = class {
        static pick(c) {
          return (c ? Array : Iterator).from([parse('1')]);
        }
      },
      built = new C();
    return C.pick(true);
  };
export const r = go();