// The assignment yields window, then a plain self read supplies the optional receiver for at.
export function read(choice) {
  const effects = [];
  globalThis.box = [3, 4]; let w; return (w = globalThis.window).self?.box.at(0);
}
