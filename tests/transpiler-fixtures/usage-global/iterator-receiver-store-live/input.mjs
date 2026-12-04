// The stored window and its self hop are both guarded before reading box.at.
export function read(choice) {
  const effects = [];
  globalThis.box = [3, 4]; let w; return (w = globalThis.window)?.self?.box.at(0);
}
