import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/web.self";
// The stored window and its self hop are both guarded before reading box.at.
export function read(choice) {
  const effects = [];
  globalThis.box = [3, 4];
  let w;
  return (w = globalThis.window)?.self?.box.at(0);
}