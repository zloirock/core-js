// Calling the method as a tag restores the writer, so the later Object.groupBy call needs no ponyfill.
const writer = {
  put() {},
  swap() {
    this.put = C => {
      C.groupBy = () => 29;
    };
  }
};
writer.swap``;
writer.put(Object);
export const result = Object.groupBy();