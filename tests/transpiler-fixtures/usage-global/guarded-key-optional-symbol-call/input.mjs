// Optional symbol key `globalThis.window?.Symbol.iterator` in call position is the sole source of `es.symbol.iterator`.
export function read() {
  const list = { undefined: 23 };
  return list[globalThis.window?.Symbol.iterator]();
}
