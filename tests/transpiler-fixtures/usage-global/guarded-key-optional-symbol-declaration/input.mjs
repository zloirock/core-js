// Optional symbol key `globalThis.window?.Symbol.iterator` in declaration destructuring is the sole source of `es.symbol.iterator`.
export function read() {
  const list = { undefined: 23 };
  const { [globalThis.window?.Symbol.iterator]: it } = list;
  return typeof it;
}
