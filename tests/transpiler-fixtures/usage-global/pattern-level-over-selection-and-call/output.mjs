import "core-js/modules/es.object.get-own-property-descriptor";
import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.namespace";
import "core-js/modules/es.reflect.get-own-property-descriptor";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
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
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.number.constructor";
import "core-js/modules/es.number.is-integer";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A pattern level over a selection or call pairs every arm and disagreeing return: each paired
// arm supplies a constructor that owns the queried static so dropping either arm loses its module.
const flag = globalThis.flag;
const make = () => ({
  a: Number
});
function pick() {
  if (flag) return {
    a: Object
  };
  return {
    a: Reflect
  };
}
const {
  a: HeadSelected
} = flag ? {
  a: Array
} : {
  a: Iterator
};
const {
  k: {
    a: NestedSelected
  }
} = {
  k: flag ? {
    a: Object
  } : {
    a: Map
  }
};
const {
  k: {
    a: NestedCall
  }
} = {
  k: make()
};
const {
  k: {
    a: NestedReturns
  }
} = {
  k: pick()
};
export const r = [HeadSelected.from([1]), NestedSelected.groupBy([1], x => x), NestedCall.isInteger(1), NestedReturns.getOwnPropertyDescriptor(val, 'a')];