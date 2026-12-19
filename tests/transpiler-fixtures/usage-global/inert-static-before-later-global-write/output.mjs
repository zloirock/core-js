import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
// In usage-global, the file-wide mutation summary sees the later `globalThis.Object` write and
// widens `box.read().at(0)` conservatively; the pure twin proves the earlier call inert and narrows to array.
const box = {
  read() {
    return [3];
  }
};
Object.keys(box);
export const result = box.read().at(0);
if (flag) globalThis.Object = other;