import _at from "@core-js/pure/actual/instance/at";
// The selected object is reached through an array index. Its getter
// returns that same object, even inside a function called with another this.
export function read() {
  const {
      data: {
        0: {
          slot: _ref
        }
      }
    } = {
      data: typeof Array !== 'undefined' ? [{
        at: 42,
        get slot() {
          return this;
        }
      }] : []
    },
    at = _at(_ref);
  return at;
}