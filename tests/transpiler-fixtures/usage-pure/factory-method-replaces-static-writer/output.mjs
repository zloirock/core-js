import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// The factory returns a method that disables the writer, so Object.groupBy still needs its ponyfill.
const writer = {
  put(C) {
    C.groupBy = () => 7;
  },
  swap: function () {
    return function () {
      this.put = () => {};
    };
  }()
};
writer.swap();
writer.put(Object);
export const result = _Object$groupBy([3], String)['3'][0];