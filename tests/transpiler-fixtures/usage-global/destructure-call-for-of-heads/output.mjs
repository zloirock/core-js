import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.is";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A for-of head over call elements pairs each element's slot value: the alias holds the slot,
// nested claims mirror the callee's literal, and a head over two elements claims both constructors.
const headed = () => ({
  a: Object
});
for (const {
  a: viaHead
} of [headed()]) use(viaHead.is(5, 5));
const headedDeep = () => ({
  n: Array
});
for (const {
  n: {
    of: viaHeadDeep
  }
} of [headedDeep()]) use(viaHeadDeep(6));
const built = () => ({
  a: Map
});
for (const {
  a: {
    groupBy: viaTwoElements
  }
} of [(() => ({
  a: Object
}))(), built()]) use(viaTwoElements([1], x => x));