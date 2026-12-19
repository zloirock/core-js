import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// Inner block binding `const x = [1, 2, 3]` narrows `.includes` to Array while outer `x: string` narrows `.at` to String.
function foo(x: string) {
  {
    const x = [1, 2, 3];
    x.includes(1);
  }
  x.at(-1);
}