// Forwarding a closed method with its original receiver gives neither of them away.
// The second method ignores its argument, so Map needs only its constructor.
function forward(fn, receiver, args) {
  return fn.apply(receiver, args);
}
const owner = { init() {}, use(C) {} };
const init = owner.init;
forward(init, (owner), []);
const use = owner.use;
use.call(owner, Map);
export const map = new Map();
