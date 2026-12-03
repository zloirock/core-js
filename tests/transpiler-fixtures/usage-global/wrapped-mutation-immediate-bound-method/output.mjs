import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The observer receives only init. Its original method ignores this, so the owner
// stays local and Map needs only its constructor.
import { observe } from 'external';
const owner = {
  init() {},
  use(C) {}
};
const init = owner.init;
observe(init);
init.bind(owner)();
const use = owner.use;
use.call(owner, Map);
export const map = new Map();