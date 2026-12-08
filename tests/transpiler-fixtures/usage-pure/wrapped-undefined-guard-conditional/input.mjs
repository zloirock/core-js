// A conditional whose undefined arm sits inside parentheses can still yield undefined,
// so an optional chain reading a realm static through it must retain its nullish guard.
export function guarded(flag) {
  return (flag ? (void 0) : globalThis)?.Promise.resolve(1);
}
