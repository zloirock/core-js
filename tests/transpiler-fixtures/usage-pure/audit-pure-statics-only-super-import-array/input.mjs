// Static-entry reverse-mapping lock for statics-only owner `array` -> `Array`: although
// `@core-js/pure/actual/array` exports a non-constructible namespace object at runtime, static
// analysis still maps `super.from` to `_Array$from`.
import MyArray from '@core-js/pure/actual/array';
class Doubler extends MyArray {
  static fromDoubled(iterable) {
    return super.from(iterable, x => x * 2);
  }
}
