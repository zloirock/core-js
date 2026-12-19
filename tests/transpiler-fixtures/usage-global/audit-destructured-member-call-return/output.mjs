import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.flat-map";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat-map";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Destructured methods, function properties, tuple callables, and fields retain their return/value
// types; distinct multi-family methods keep every narrowed path independently observable.
interface Api {
  list(): number[];
  text: () => string;
  xs: number[];
}
declare const api: Api;
declare const pair: [() => number[], string];
const {
  list,
  text
} = api;
const {
  xs
} = api;
const [made] = pair;
export const a = list().at(0);
export const b = text().includes('a');
export const c = xs.find(Boolean);
export const d = made().flatMap(x => [x]);