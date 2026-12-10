import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// `Extract<(A | B), Target>` peels parenthesized unions on both parsers, narrowing `x.at(-1)`
// strictly to `es.array.at` and `y.includes('a')` strictly to `es.string.includes`.
function foo(x: Extract<(string | number[]), number[]>) {
  x.at(-1);
}
function bar(y: Extract<(string | number[]), string>) {
  y.includes('a');
}
foo([1]);
bar('a');