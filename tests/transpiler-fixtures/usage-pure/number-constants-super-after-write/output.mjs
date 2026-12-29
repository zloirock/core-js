import _Number$EPSILON from "@core-js/pure/actual/number/epsilon";
import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
import _Number$MIN_SAFE_INTEGER from "@core-js/pure/actual/number/min-safe-integer";
var _Number$EPSILONWritten, _Number$MAX_SAFE_INTEGERWritten, _Number$MIN_SAFE_INTEGERWritten;
// Build must terminate when super reads Number constants after direct writes: each read emits one
// write-flag guard over its pure constant import instead of recursing infinitely.
export function install(value) {
  Number.EPSILON = value, _Number$EPSILONWritten = true;
  Number.MAX_SAFE_INTEGER = value, _Number$MAX_SAFE_INTEGERWritten = true;
  Number.MIN_SAFE_INTEGER = value, _Number$MIN_SAFE_INTEGERWritten = true;
}
export class Sub extends Number {
  static read() {
    return [!_Number$EPSILONWritten ? _Number$EPSILON : super.EPSILON, !_Number$MAX_SAFE_INTEGERWritten ? _Number$MAX_SAFE_INTEGER : super.MAX_SAFE_INTEGER, !_Number$MIN_SAFE_INTEGERWritten ? _Number$MIN_SAFE_INTEGER : super.MIN_SAFE_INTEGER];
  }
}