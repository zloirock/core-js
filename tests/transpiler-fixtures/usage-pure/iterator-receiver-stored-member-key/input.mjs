// Storing into `box.w = globalThis.window` ahead of `.self?.[...]` captures the stored value once via an IIFE before key effects.
export function read(choice) {
  const effects = [];
  globalThis.box = [3]; const box = {}; return (box.w = globalThis.window).self?.[(effects.push("key"), "box")].at(0);
}
