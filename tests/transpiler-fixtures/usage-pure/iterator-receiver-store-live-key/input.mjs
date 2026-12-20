// Optional `(w = globalThis.window)?.self?.[key]` keeps the null guard on `w` and reads `w[key]` for an opaque key.
export function read(choice) {
  const effects = [];
  globalThis.box = [3, 4]; Array.prototype.extra = 1; const key = ["b", "o", "x"].join(""); let w; return (w = globalThis.window)?.self?.[key].at(0);
}
