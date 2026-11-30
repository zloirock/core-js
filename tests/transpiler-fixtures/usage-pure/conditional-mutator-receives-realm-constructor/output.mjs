import _globalThis from "@core-js/pure/actual/global-this";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
// Replacing put skips the installation. Otherwise the explicit store reaches Object
// through its realm-qualified name and the installed method keeps its call receiver.
function swap() {
  this.put = () => 0;
}
function read(replace) {
  const writer = {
    put(C) {
      _Reflect$set(C, 'groupBy', function () {
        return this === C ? 17 : 0;
      });
    },
    swap
  };
  if (replace) writer.swap();
  writer.put(_globalThis.Object);
  const groups = (!("groupBy" in Object) ? {
    groupBy: _Object$groupBy
  } : Object).groupBy([3], String);
  return typeof groups === 'number' ? groups : groups['3'][0];
}
export const result = [read(true), read(false)];