import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
// The build must finish even when a dependency can call read before module
// initialization. The saved Array needs its own from after the global write.
import './setup.mjs';
export function read(value, items) {
  const {
      parse
    } = JSON,
    Saved = Array,
    stored = globalThis.Array = value;
  return [Saved.from(items, parse), stored];
}