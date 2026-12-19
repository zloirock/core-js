// The self slot may hold a replacement object or null before the optional at path.
export function read(choice) {
  const effects = [];
  globalThis.self = choice ? { box: [7] } : null; let w; return (w = globalThis.window).self?.box.at(0);
}
