import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.map";
import "core-js/modules/es.array.species";
import "core-js/modules/es.string.at";
// Always-truthy left operands narrow logical expressions: `Array.prototype || {}` keeps `map`,
// `arr ?? []` keeps `es.array.includes` only, and `arr && 'yz'` keeps `es.string.at` only.
const {
  map
} = Array.prototype || {};
export const r1 = typeof map;
const arr = [1, 2];
export const r2 = (arr ?? []).includes(1);
export const r4 = (arr && 'yz').at(-1);