import "core-js/modules/es.error.cause";
import "core-js/modules/es.error.is-error";
// A saved method must read isError on the actual receiver.
class CustomError extends Error {
  static check(value) {
    return this.isError(value);
  }
}
const check = CustomError.check;
const other = {
  get isError() {
    return function () {
      return this === other && 99;
    };
  }
};
export const result = check.call(other, 0);