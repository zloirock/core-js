import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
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
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Namespaced JSX names lower to strings, so neither half references a global (`Symbol`, `Promise`,
// `URL`, `AggregateError` stay uninjected), while bare `<Map />` and `<Set.Sub />` do inject.
export const nsTagNamespace = <Symbol:x y={1} />;
export const nsTagName = <ns:Promise y={2} />;
export const nsAttrNamespace = <Other URL:z={3} />;
export const nsAttrName = <Other z:AggregateError={4} />;
export const referenced = [<Map x={5} />, <Set.Sub y={6} />];