import "core-js/modules/es.array.of";
import "core-js/modules/es.number.constructor";
import PureIterator from '@core-js/pure/actual/iterator';
PureIterator.from = replacement;
export function install(target) {
  target.from = replacement;
  target.keys = replacement;
}
export function setConstant(value) {
  Number.EPSILON = value;
}
export function setArrayMethod(key, value) {
  Array[key ?? 'of'] = value;
}