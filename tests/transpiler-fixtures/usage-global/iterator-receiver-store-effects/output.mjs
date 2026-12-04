import "core-js/modules/es.array.at";
import "core-js/modules/es.array.push";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/web.self";
// The prefix, computed key and argument have separate effects around the optional call path.
export function read(choice) {
  const effects = [];
  globalThis.box = [3];
  let w;
  return (effects.push("prefix"), w = globalThis.window).self?.[effects.push("key"), "box"].at((effects.push("arg"), 0));
}