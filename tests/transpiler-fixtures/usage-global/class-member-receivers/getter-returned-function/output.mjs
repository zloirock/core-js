import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// Calling the function in the getter slot supplies Lists as its receiver.
class Lists extends Array {
  static get read() {
    return function () {
      return this.from('x')[0];
    };
  }
}
export const result = Lists.read();