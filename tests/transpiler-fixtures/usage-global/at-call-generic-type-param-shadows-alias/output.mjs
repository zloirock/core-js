import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// Generic parameter `T` shadows outer `type T = string[]`, so `identity(42)` narrows to number and `.at(0)` injects no array/string polyfill.
type T = string[];
function identity<T>(x: T): T {
  return x;
}
identity(42).toFixed(2);
// @ts-expect-error negative probe asserting narrowed number omits array/string .at
identity(42).at(0);