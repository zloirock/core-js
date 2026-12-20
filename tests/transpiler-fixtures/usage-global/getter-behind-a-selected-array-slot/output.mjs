import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The selected object is reached through an array index. Its getter
// returns that same object, even inside a function called with another this.
export function read() {
  const {
    data: {
      0: {
        slot: {
          at
        }
      }
    }
  } = {
    data: typeof Array !== 'undefined' ? [{
      at: 42,
      get slot() {
        return this;
      }
    }] : []
  };
  return at;
}