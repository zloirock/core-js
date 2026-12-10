import "core-js/modules/es.string.at";
// A bare-`T` Flow generic parameter binds the concrete `'abc'` argument instead of its `number[]`
// default, narrowing `bare('abc').at(0)` strictly to `es.string.at`.
function bare<T = number[]>(x: T): T {
  return x;
}
bare('abc').at(0);