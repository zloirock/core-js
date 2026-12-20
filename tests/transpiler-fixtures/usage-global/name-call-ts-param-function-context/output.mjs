import "core-js/modules/es.function.name";
// Parameter typed `Function` narrows receiver so `.name` injects `es.function.name` and `.at(0)` injects no array/string polyfill.
function foo(x: Function) {
  x.name;
  // @ts-expect-error negative probe asserting narrowed Function omits array/string .at
  x.at(0);
}