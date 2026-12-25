import "core-js/modules/es.object.assign";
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
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.set.constructor";
import "core-js/modules/es.set.species";
import "core-js/modules/es.set.difference";
import "core-js/modules/es.set.intersection";
import "core-js/modules/es.set.is-disjoint-from";
import "core-js/modules/es.set.is-subset-of";
import "core-js/modules/es.set.is-superset-of";
import "core-js/modules/es.set.symmetric-difference";
import "core-js/modules/es.set.union";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.to-well-formed";
import "core-js/modules/es.weak-map.constructor";
import "core-js/modules/es.weak-map.get-or-insert";
import "core-js/modules/es.weak-map.get-or-insert-computed";
import "core-js/modules/esnext.promise.all-keyed";
import "core-js/modules/esnext.promise.all-settled-keyed";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.url.constructor";
import "core-js/modules/web.url.can-parse";
import "core-js/modules/web.url-search-params.constructor";
// `extends` base unions resolve at the class capture point despite later method-local shadows or
// post-capture writes; each class owns its own static (`from`, `canParse`, `fromCodePoint`).
let shadowedAlias;
switch (c) {
  case 1:
    shadowedAlias = Boolean;
    break;
  default:
    shadowedAlias = Array;
}
class OverShadowedAlias extends shadowedAlias {
  static go() {
    const shadowedAlias = Promise;
    return [shadowedAlias, super.from('ab')];
  }
}
let shadowedNs;
switch (c) {
  case 1:
    shadowedNs = {
      Base: Boolean
    };
    break;
  default:
    shadowedNs = {
      Base: URL
    };
}
class OverShadowedContainer extends shadowedNs.Base {
  static go() {
    const shadowedNs = {
      Base: WeakMap
    };
    return [shadowedNs, super.canParse('https://example.com')];
  }
}
let writtenAfter = {
  Base: Boolean
};
if (c) writtenAfter = {
  Base: String
};
class OverWriteAfterCapture extends writtenAfter.Base {
  static go() {
    writtenAfter = {
      Base: Set
    };
    return super.fromCodePoint(65);
  }
}
export { OverShadowedAlias, OverWriteAfterCapture };
export const rContainer = c === 1 ? undefined : OverShadowedContainer.go();