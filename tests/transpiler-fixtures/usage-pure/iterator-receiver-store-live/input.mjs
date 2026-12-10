// Optional `(w = globalThis.window)?.self?.box` preserves the null guard on `w` while collapsing `.self?.`.
export function read(choice) {
  const effects = [];
  globalThis.box = [3, 4]; let w; return (w = globalThis.window)?.self?.box.at(0);
}
