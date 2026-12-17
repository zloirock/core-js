import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The getter runs on its owner. Either the built-in or a supplied method can win.
export function read(impl) {
  const config = {
    impl,
    get List() {
      return this.impl || Array;
    }
  };
  const {
    List
  } = config;
  return List.from('ab');
}