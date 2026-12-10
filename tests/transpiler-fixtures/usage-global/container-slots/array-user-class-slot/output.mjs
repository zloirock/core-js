// A user class defining `static from()` in an array slot stays native and injects no `es.array.from`.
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