import "core-js/modules/es.array.at";
// Omitted type argument on `Box` uses its declared `= number[]` default, narrowing `.at(0)` to `es.array.at`.
interface Box<T = number[]> {
  v: T;
}
declare const defaultedBox: Box;
defaultedBox.v.at(0);