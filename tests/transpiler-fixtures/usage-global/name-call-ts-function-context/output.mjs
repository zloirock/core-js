import "core-js/modules/es.function.name";
// `(x as Function)` narrows to `Function`, so `.name` injects `es.function.name` and `.at(0)` injects no array/string polyfill.
(x as Function).name;
// @ts-expect-error negative probe asserting narrowed Function omits array/string .at
(x as Function).at(0);