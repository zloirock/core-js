import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Mapped-type rename widening to bare `string` yields an index signature over the full value union,
// so `widened.arr.at(0)` emits both `es.array.at` and `es.string.at`.
type Source = {
  arr: number[];
  text: string;
};
type Widened = { [K in keyof Source as string]: Source[K] };
declare const widened: Widened;
export const last = widened.arr.at(0);