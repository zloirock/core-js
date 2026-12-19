// A private method destructuring a constructor out of a literal wrapper injects `Promise.allSettled`
// and its constructor dependencies in usage-global (the pure twin loads the full Promise namespace).
class Factory {
  static #read({ C }) {
    return typeof C.allSettled;
  }
  static run() {
    return Factory.#read({ C: Promise });
  }
}
Factory.run();
