// Collapsing `.self?.` after storing `globalThis.window` drops the redundant hop and reads `(w = _globalThis.window).box`.
export function read(choice) {
  const effects = [];
  globalThis.box = [3, 4]; let w; return (w = globalThis.window).self?.box.at(0);
}
