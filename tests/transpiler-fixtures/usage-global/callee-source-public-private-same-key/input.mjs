// Public `["#c"]()` returns `Promise` (`es.promise.with-resolvers`), while private `#c()` returns
// a user object with `race` (must not inject `es.promise.race`).
const effects = [];
let r;
class F {
  static #c() {
    return {
      race: 17
    };
  }
  static ["#c"]() {
    return Promise;
  }
  static run() {
    return [F.#c().race, typeof F["#c"]().withResolvers];
  }
}
r = F.run();
export { r, effects };
