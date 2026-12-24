import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _includes from "@core-js/pure/actual/instance/includes";
// A callback with a rest parameter receives the whole list too and can store an array in it, so
// `includes` stays generic for the element found later.
declare function load(): string[];
class Changed {
  names: string[] = load();
  touch() {
    this.names.forEach((...args: any[]) => {
      args[2][0] = [7];
    });
  }
  read(skip: string) {
    var _ref;
    const found = _findMaybeArray(_ref = this.names).call(_ref, it => it !== skip)!;
    return _includes(found).call(found, 'a');
  }
}
const changed = new Changed();
changed.touch();
use(changed.read('x'));