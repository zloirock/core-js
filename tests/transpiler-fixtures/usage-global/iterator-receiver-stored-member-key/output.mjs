import "core-js/modules/es.array.at";
import "core-js/modules/es.array.push";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/web.self";
// Writing window to a member supplies the receiver. The computed key runs only on the live path.
export function read(choice) {
  const effects = [];
  globalThis.box = [3];
  const box = {};
  return (box.w = globalThis.window).self?.[effects.push("key"), "box"].at(0);
}