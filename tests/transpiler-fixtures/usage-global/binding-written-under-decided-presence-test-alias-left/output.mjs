import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// An opaque left operand of `||` makes the string reassignment conditional, so `value`
// remains `Array | string` and `.at(0)` must serve both families rather than narrowing to string.
const config = APP_CONFIG;
export function aliasLeft() {
  let value = [1];
  config || (value = 'abc');
  return value.at(0);
}