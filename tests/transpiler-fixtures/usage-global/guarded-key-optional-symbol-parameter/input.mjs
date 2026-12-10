// Optional symbol key `globalThis.window?.Symbol.iterator` in parameter destructuring is the sole source of `es.symbol.iterator`.
export function read() {
  const list = { undefined: 23 };
  function pick({ [globalThis.window?.Symbol.iterator]: it }) { return typeof it; }
  return pick(list);
}
