import _Array$from from "@core-js/pure/actual/array/from";
// Static-entry reverse-mapping lock for statics-only owner `array` -> `Array`: although
// `@core-js/pure/actual/array` exports a non-constructible namespace object at runtime, static
// analysis still maps `super.from` to `_Array$from`.
import MyArray from '@core-js/pure/actual/array';
class Doubler extends MyArray {
  static fromDoubled(iterable) {
    return _Array$from.call(this, iterable, x => x * 2);
  }
}