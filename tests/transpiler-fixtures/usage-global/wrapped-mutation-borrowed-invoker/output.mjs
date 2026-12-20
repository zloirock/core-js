import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The borrowed function can have its own call. A cast around it must preserve
// the escape of the receiver and its stored constructor.
const owner = {
  init() {},
  C: Map
};
const init = owner.init;
(init as any).call = capture;
(init as any).call(owner);
export const size = new Map().size;