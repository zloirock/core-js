import "core-js/modules/es.parse-float";
import "core-js/modules/es.parse-int";
import "core-js/modules/es.number.constructor";
import "core-js/modules/es.number.epsilon";
import "core-js/modules/es.number.is-finite";
import "core-js/modules/es.number.is-integer";
import "core-js/modules/es.number.is-nan";
import "core-js/modules/es.number.is-safe-integer";
import "core-js/modules/es.number.max-safe-integer";
import "core-js/modules/es.number.min-safe-integer";
import "core-js/modules/es.number.parse-float";
import "core-js/modules/es.number.parse-int";
// Reading Number constants through super on an exported subclass after direct writes loads the
// Number family modules required by the exported subclass and its static reads.
export function install(value) {
  Number.EPSILON = value;
  Number.MAX_SAFE_INTEGER = value;
  Number.MIN_SAFE_INTEGER = value;
}
export class Sub extends Number {
  static read() {
    return [super.EPSILON, super.MAX_SAFE_INTEGER, super.MIN_SAFE_INTEGER];
  }
}