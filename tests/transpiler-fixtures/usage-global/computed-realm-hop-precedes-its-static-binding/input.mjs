// The computed hop key `key()` runs before `resolve` is initialized; `next` reads `globalThis.next`
// directly alongside the `Promise.resolve` extraction.
export function read(log) {
  function key() {
    log.push(typeof resolve);
    return 'Promise';
  }
  var { globalThis: { [key()]: { resolve } }, next } = globalThis;
  return [resolve, next];
}
