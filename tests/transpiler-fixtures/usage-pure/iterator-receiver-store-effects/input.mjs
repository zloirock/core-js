// Sequence prefix, computed-key, and argument side effects stay in source order around the stored `window` receiver.
export function read(choice) {
  const effects = [];
  globalThis.box = [3]; let w; return (effects.push("prefix"), (w = globalThis.window)).self?.[(effects.push("key"), "box")].at((effects.push("arg"), 0));
}
