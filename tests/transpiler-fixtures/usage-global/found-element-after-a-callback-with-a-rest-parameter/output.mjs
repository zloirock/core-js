import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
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
    const found = this.names.find(it => it !== skip)!;
    return found.includes('a');
  }
}
const changed = new Changed();
changed.touch();
use(changed.read('x'));