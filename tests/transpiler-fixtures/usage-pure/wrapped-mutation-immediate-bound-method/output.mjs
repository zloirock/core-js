import _Map from "@core-js/pure/actual/map/constructor";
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
use.call(owner, _Map);
export const map = new _Map();