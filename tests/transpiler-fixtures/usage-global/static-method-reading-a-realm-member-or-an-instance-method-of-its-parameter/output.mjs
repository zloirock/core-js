import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.regexp.exec";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.replace";
import "core-js/modules/es.string.replace-all";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible calls hand `read` the global object and a string. Each read keeps its own
// receiver: the modules of `replaceAll` are added beside those of `Array.from`.
import Base from './base.mjs';
class C extends Base {
  static read(value) {
    return typeof value === 'string' ? value.replaceAll('a', 'b') : value.Array.from([1]);
  }
}
new C();
C.read(globalThis);
export const text = C.read('aba');