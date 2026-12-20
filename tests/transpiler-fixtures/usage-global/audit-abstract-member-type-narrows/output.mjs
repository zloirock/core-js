import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
import "core-js/modules/es.iterator.to-array";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.set.constructor";
import "core-js/modules/es.set.species";
import "core-js/modules/es.set.difference";
import "core-js/modules/es.set.intersection";
import "core-js/modules/es.set.is-disjoint-from";
import "core-js/modules/es.set.is-subset-of";
import "core-js/modules/es.set.is-superset-of";
import "core-js/modules/es.set.symmetric-difference";
import "core-js/modules/es.set.union";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Indexed access into abstract class members narrows both `Repo` (`Set`/`Map` iterators without
// array/DOM keys/entries) and `Rows` (`number[]` `.at` and `string` `.includes`).
abstract class Repo {
  abstract cache: Set<number>;
  abstract load(): Map<string, number>;
}
function use(x: Repo['cache'], f: Repo['load']) {
  x.keys().toArray();
  f().entries().find(Boolean);
}
abstract class Rows {
  abstract cache: number[];
  abstract load(): string;
}
function read(x: Rows['cache'], f: Rows['load']) {
  x.at(0);
  f().includes('k');
}