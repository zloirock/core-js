import _Object$groupBy from "@core-js/pure/actual/object/group-by";
var _Object$groupByWritten;
// Replacing the writer conditionally leaves Object.groupBy needing a ponyfill on the path that skips installation.
function swap() {
  this.put = () => 0;
}
function read(replace) {
  const writer = {
    put(C) {
      C.groupBy = () => 7, C === Object && (_Object$groupByWritten = true);
    },
    swap
  };
  if (replace) writer.swap();
  writer.put(Object);
  const groups = (!_Object$groupByWritten ? {
    groupBy: _Object$groupBy
  } : Object).groupBy([3], String);
  return typeof groups === 'number' ? groups : groups['3'][0];
}
export const result = [read(true), read(false)];