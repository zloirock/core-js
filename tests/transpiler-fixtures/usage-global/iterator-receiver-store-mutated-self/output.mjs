import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/web.self";
// The self slot may hold a replacement object or null before the optional at path.
export function read(choice) {
  const effects = [];
  globalThis.self = choice ? {
    box: [7]
  } : null;
  let w;
  return (w = globalThis.window).self?.box.at(0);
}