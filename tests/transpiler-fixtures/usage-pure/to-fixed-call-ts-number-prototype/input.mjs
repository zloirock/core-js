// Parameter typed `number` narrows receiver so `.toFixed(2)` rewrites to `number/instance/to-fixed` while `.at(0)` stays untouched without generic instance rewrite.
function f(x: number) {
  x.toFixed(2);
  // @ts-expect-error negative probe asserting narrowed number omits generic at
  x.at(0);
}
