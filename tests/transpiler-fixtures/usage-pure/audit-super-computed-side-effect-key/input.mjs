// `super[(fn(), 'try')]()` on a local `class C extends Promise`: without exporting `C`, `Promise`
// stays constructor-only and `super[(fn(), 'try')]` rewrites through the inherited-static remap
// to `fn(), _Promise$try.call(this, () => 1)`, preserving the key's side-effect prefix ahead of the call.
let counter = 0;
function fn() { counter++; return null; }
class C extends Promise {
  static run() { return super[(fn(), 'try')](() => 1); }
}
export const r = C.run() instanceof C;
export { counter };
