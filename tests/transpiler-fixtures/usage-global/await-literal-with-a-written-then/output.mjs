import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.with-resolvers";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.set.constructor";
import "core-js/modules/es.set.species";
import "core-js/modules/es.set.difference";
import "core-js/modules/es.set.intersection";
import "core-js/modules/es.set.is-disjoint-from";
import "core-js/modules/es.set.is-subset-of";
import "core-js/modules/es.set.is-superset-of";
import "core-js/modules/es.set.symmetric-difference";
import "core-js/modules/es.set.union";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Writing `Object.prototype.then` turns awaited literals into thenables: `viaRecord` injects no
// `es.array.of`, while `viaList` still conservatively brings in `es.promise.with-resolvers`
// alongside array-pattern `es.array.from` (the pure twin keeps both reads native).
Object.prototype.then = function (done) {
  delete Object.prototype.then;
  done({
    a: Set
  });
};
const record = () => ({
  a: Array
});
const list = () => [Promise];
export async function viaRecord() {
  const {
    a: A
  } = await record();
  return A.of(1);
}
export async function viaList() {
  const [P] = await list();
  return P.withResolvers();
}