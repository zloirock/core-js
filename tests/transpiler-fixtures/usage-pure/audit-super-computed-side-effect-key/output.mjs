import _Promise from "@core-js/pure/actual/promise/constructor";
import _Promise$try from "@core-js/pure/actual/promise/try";
// `super[(fn(), 'try')]()` on a local `class C extends Promise`: without exporting `C`, `Promise`
// stays constructor-only and `super[(fn(), 'try')]` rewrites through the inherited-static remap
// to `fn(), _Promise$try.call(this, () => 1)`, preserving the key's side-effect prefix ahead of the call.
let counter = 0;
function fn() {
  counter++;
  return null;
}
class C extends _Promise {
  static run() {
    return fn(), _Promise$try.call(this, () => 1);
  }
}
export const r = C.run() instanceof C;
export { counter };