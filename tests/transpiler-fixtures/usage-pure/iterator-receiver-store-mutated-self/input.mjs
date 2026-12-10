// Mutating `globalThis.self` prevents `.self?.` collapse and preserves the optional check on `(w = _globalThis.window).self`.
export function read(choice) {
  const effects = [];
  globalThis.self = choice ? { box: [7] } : null; let w; return (w = globalThis.window).self?.box.at(0);
}
