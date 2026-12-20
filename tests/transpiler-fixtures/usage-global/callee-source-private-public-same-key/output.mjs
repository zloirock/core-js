import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.with-resolvers";
// Private `#c()` returns `Promise` (`es.promise.with-resolvers`), while public `["#c"]()` returns
// a user object with `race` (must not inject `es.promise.race`).
const effects = [];
let r;
class F {
  static ["#c"]() {
    return {
      race: 17
    };
  }
  static #c() {
    return Promise;
  }
  static run() {
    return [typeof F.#c().withResolvers, F["#c"]().race];
  }
}
r = F.run();
export { r, effects };