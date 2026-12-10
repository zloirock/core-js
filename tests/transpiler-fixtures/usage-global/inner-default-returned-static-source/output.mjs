import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.push";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A selecting factory (`Map.groupBy`) and its default arm (`Object.groupBy`) each contribute a distinct static module.
const events = [];
const choose = events.length === 0;
function select() {
  return {
    k: choose ? Map : undefined
  };
}
const {
  k: {
    groupBy,
    [(events.push('key'), 'missing')]: value
  } = Object
} = select();
use(groupBy([3], x => x), value, events);