import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.all-settled";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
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
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.iterator.join";
import "core-js/modules/es.iterator.map";
import "core-js/modules/es.iterator.reduce";
import "core-js/modules/es.iterator.some";
import "core-js/modules/es.iterator.take";
import "core-js/modules/es.iterator.to-array";
import "core-js/modules/es.iterator.windows";
import "core-js/modules/es.iterator.zip";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Chain assignments in pattern slots, branching arms, container slots, and callee inits install
// the chain tail; using `Iterator.zip` keeps the branching arm unmasked by array-pattern syntax.
let key = 'isArray',
  k2;
[key] = [k2 = 'fromAsync'];
export const patternSlot = Array[key]([]);
let arm = [Object],
  a2;
arm = c ? a2 = [Iterator] : [Object];
const [{
  zip
}] = arm;
export const branchingArm = zip([]);
const box = {
  k: Object
};
let s2;
box.k = s2 = Promise;
const {
  k: {
    allSettled
  }
} = box;
export const containerSlot = allSettled([]);
let m2;
const mk = m2 = () => globalThis;
export const calleeInit = mk().Array.of(1);