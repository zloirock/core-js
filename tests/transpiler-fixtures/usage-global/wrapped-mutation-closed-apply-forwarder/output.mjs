import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Forwarding a closed method with its original receiver gives neither of them away.
// The second method ignores its argument, so Map needs only its constructor.
function forward(fn, receiver, args) {
  return fn.apply(receiver, args);
}
const owner = {
  init() {},
  use(C) {}
};
const init = owner.init;
forward(init, owner, []);
const use = owner.use;
use.call(owner, Map);
export const map = new Map();