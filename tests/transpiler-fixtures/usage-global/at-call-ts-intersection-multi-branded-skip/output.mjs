import "core-js/modules/es.string.at";
// Multi-branded intersection `string & ...` narrows `x.at(0)` strictly to `es.string.at` without a string initializer.
type Branded = string & {
  __brand: true;
} & {
  __tag: "x";
};
declare const x: Branded;
x.at(0);