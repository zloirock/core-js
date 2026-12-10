// Optional symbol key `globalThis.window?.Symbol.iterator` in member read position is the sole source of `es.symbol.iterator`.
export function read() {
  const list = { undefined: 23 };
  return typeof list[globalThis.window?.Symbol.iterator];
}
