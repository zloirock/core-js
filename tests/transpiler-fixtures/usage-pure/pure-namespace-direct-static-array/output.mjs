import _Array$from from "@core-js/pure/actual/array/from";
// Statics-only `array` pure namespace entry maps back to `Array` so `MyArray.from`
// narrows to `array/from`. `@core-js/pure/actual/array` exports a namespace object,
// not a constructor.
import MyArray from '@core-js/pure/actual/array';
export function fromDoubled(iterable) {
  return _Array$from(iterable, x => x * 2);
}