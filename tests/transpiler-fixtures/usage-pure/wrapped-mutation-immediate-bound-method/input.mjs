// The observer receives only init. Its original method ignores this, so the owner
// stays local and Map needs only its constructor.
import { observe } from 'external';
const owner = { init() {}, use(C) {} };
const init = owner.init;
observe(init);
init.bind(owner)();
const use = owner.use;
use.call(owner, Map);
export const map = new Map();
