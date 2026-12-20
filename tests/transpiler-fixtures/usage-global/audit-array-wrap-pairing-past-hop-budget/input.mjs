// An array-wrapped parameter pairing positionally past 32 nesting levels still resolves `Array.of`
// without being masked by the array-pattern protocol's `es.array.from`.
export function paired([[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[{ of }]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]] = [[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[Array]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]) {
  return of(1);
}
