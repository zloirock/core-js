// The setter stores window for the navigation. Reading the assignment result must not call the getter.
export function read(choice) {
  const effects = [];
  globalThis.box = [3]; const box = { get w() { throw new Error("getter"); }, set w(value) { effects.push("write"); } }; return (box.w = globalThis.window).self?.[(effects.push("key"), "box")].at(0);
}
