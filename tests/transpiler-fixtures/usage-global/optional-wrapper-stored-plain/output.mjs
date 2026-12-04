import "core-js/modules/es.global-this";
import "core-js/modules/web.self";
// The assignment stores window and supplies the receiver of the optional self read without a TypeScript
// wrapper.
export function read(choice) {
  const effects = [];
  let held;
  return (held = globalThis.window)?.self.box;
}