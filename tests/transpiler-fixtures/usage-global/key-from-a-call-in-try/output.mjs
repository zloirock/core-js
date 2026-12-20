import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// Global mode currently includes Array.from from the initial key.
// The later write can also select Array.of, which is not yet included.
export function read(flag) {
  let name = 'from';
  function keys() {
    return {
      method: name
    };
  }
  if (flag) name = 'of';
  let key;
  try {
    ({
      method: key
    } = keys());
  } finally {}
  return Array[key]([1]);
}