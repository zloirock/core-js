// Destructuring off a `number` parameter rewrites `{ toFixed }` to `number/instance/to-fixed` while leaving `{ at }` untouched without generic instance rewrite.
function f(n: number) {
  const { toFixed } = n;
  // @ts-expect-error negative probe asserting narrowed number omits generic at
  const { at } = n;
}
