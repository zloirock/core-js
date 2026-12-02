// After reverse the writer occupies slot zero. Calling it installs the method read from Object.
function put(C) {
  C.groupBy = () => 81;
}
function noop() {}
const writers = [noop, put];
writers.reverse();
writers[0](Object);
export const result = Object.groupBy('a', String);