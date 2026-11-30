// Replacing put skips the installation. Otherwise the explicit store reaches Object
// through its realm-qualified name and the installed method keeps its call receiver.
function swap() { this.put = () => 0; }
function read(replace) {
  const writer = {
    put(C) { Reflect.set(C, 'groupBy', function () { return this === C ? 17 : 0; }); },
    swap,
  };
  if (replace) writer.swap();
  writer.put(globalThis.Object);
  const groups = Object.groupBy([3], String);
  return typeof groups === 'number' ? groups : groups['3'][0];
}
export const result = [read(true), read(false)];
