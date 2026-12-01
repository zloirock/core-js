import _Array$from from "@core-js/pure/actual/array/from";
// Calling the function in the getter slot supplies Lists as its receiver.
class Lists extends Array {
  static get read() {
    return function () {
      return _Array$from.call(this, 'x')[0];
    };
  }
}
export const result = Lists.read();