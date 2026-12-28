import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.error.cause";
import "core-js/modules/es.aggregate-error.constructor";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.reject";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.all";
import "core-js/modules/es.promise.all-settled";
import "core-js/modules/es.promise.any";
import "core-js/modules/es.promise.race";
import "core-js/modules/es.promise.try";
import "core-js/modules/es.promise.with-resolvers";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/esnext.promise.all-keyed";
import "core-js/modules/esnext.promise.all-settled-keyed";
import "core-js/modules/web.dom-collections.iterator";
// Superclass alias chains resolve each hop in its declaration scope despite inner shadows:
// `Derived` owns `Promise` and `MemberDerived` owns `Map`, so neither masks the other.
const Base = globalThis.Promise;
const Mid = Base;
function makeClass() {
  const Base = userLibrary;
  return class Derived extends Mid {
    static build() {
      return super.race([]);
    }
  };
}
export { makeClass };
const RealContainer = globalThis;
const Container = RealContainer;
function makeMemberClass() {
  const RealContainer = userObj;
  return class MemberDerived extends Container.Map {
    static build() {
      return super.groupBy([], x => x);
    }
  };
}
export { makeMemberClass };