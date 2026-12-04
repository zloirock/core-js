// Optional window and self hops guard the computed box key before the at call.
export function read(choice) {
  const effects = [];
  globalThis.box = [3, 4]; Array.prototype.extra = 1; const key = ["b", "o", "x"].join(""); let w; return (w = globalThis.window)?.self?.[key].at(0);
}
