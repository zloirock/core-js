// Shadowed `undefined` inside a guard-shaped conditional (wrapped or bare) is a live runtime
// value, not a missing branch: neither alias resolution nor proxy-global type narrowing may
// collapse it to `globalThis`.
export function readAlias(flag: boolean, undefined: any) {
  const wrapped = flag ? (undefined as any) : globalThis;
  const bare = flag ? undefined : globalThis;
  return [wrapped ? wrapped.Object.assign({}, { a: 1 }) : null, bare ? bare.Object.hasOwn({}, 'a') : null];
}

export function readDirect(flag: boolean, undefined: any) {
  return [
    (flag ? (undefined as any) : globalThis).Array.from([1]).at(-1),
    (flag ? undefined : globalThis).Array.of(1).includes(1),
  ];
}
