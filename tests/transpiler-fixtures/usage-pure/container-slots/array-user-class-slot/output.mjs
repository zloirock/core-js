// A user class held in an array slot retains its own static method even when it shares
// the built-in static name `from`.
const classInSlotStaysNative = function () {
  const {
    0: {
      from
    }
  } = [class Holder {
    static from() {
      return 1;
    }
  }];
  return from;
}();
export { classInSlotStaysNative };